import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { stripHtmlToText } from "@/lib/sanitize";
import { triageUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireEditorialSession(request, ["admin", "editor", "reviewer"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = triageUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input.", issues: parsed.error.issues }, { status: 400 });
  }

  const existing = await db
    .select()
    .from(schema.triageSubmissions)
    .where(eq(schema.triageSubmissions.id, id))
    .limit(1);

  if (!existing[0]) {
    return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  }

  const updates: Partial<typeof schema.triageSubmissions.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  };
  if (parsed.data.status) updates.status = parsed.data.status;
  if (parsed.data.reviewNote !== undefined) {
    updates.reviewNote = stripHtmlToText(parsed.data.reviewNote, 2000);
  }
  if (parsed.data.linkedFactCheckId !== undefined) {
    updates.linkedFactCheckId = parsed.data.linkedFactCheckId;
  }

  await db
    .update(schema.triageSubmissions)
    .set(updates)
    .where(eq(schema.triageSubmissions.id, id));

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "TRIAGE_UPDATED",
    entityType: "triage_submission",
    entityId: id,
    details: { previousStatus: existing[0].status, newStatus: parsed.data.status ?? existing[0].status },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireEditorialSession(request, ["admin", "editor"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { id } = await context.params;
  await db.delete(schema.triageSubmissions).where(eq(schema.triageSubmissions.id, id));
  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "TRIAGE_DELETED",
    entityType: "triage_submission",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
