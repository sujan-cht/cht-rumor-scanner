import { NextResponse } from "next/server";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase-admin";
import { stripHtmlToText } from "@/lib/sanitize";
import { triageUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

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

  const ref = getAdminDb().collection("triage_submissions").doc(id);
  const snap = await ref.get();
  if (!snap.exists) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  const existing = snap.data() as { status?: string };

  const updates: Record<string, unknown> = { updatedAt: new Date().toISOString() };
  if (parsed.data.status) updates.status = parsed.data.status;
  if (parsed.data.reviewNote !== undefined) {
    updates.reviewNote = stripHtmlToText(parsed.data.reviewNote, 2000);
  }
  if (parsed.data.linkedFactCheckId !== undefined) {
    updates.linkedFactCheckId = parsed.data.linkedFactCheckId;
  }

  await ref.set(updates, { merge: true });
  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "TRIAGE_UPDATED",
    entityType: "triage_submission",
    entityId: id,
    details: { previousStatus: existing.status, newStatus: parsed.data.status ?? existing.status },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await context.params;
  await getAdminDb().collection("triage_submissions").doc(id).delete();
  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "TRIAGE_DELETED",
    entityType: "triage_submission",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
