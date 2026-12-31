import { NextResponse } from "next/server";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { getAdminDb, hasAdminCredentials } from "@/lib/firebase-admin";
import {
  deleteLocalEntityPermanently,
  mutateLocalStore,
  trashLocalEntity,
} from "@/lib/local-store";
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

  const updates: Record<string, unknown> = { updatedAt: new Date().toISOString() };
  if (parsed.data.status) updates.status = parsed.data.status;
  if (parsed.data.reviewNote !== undefined) {
    updates.reviewNote = stripHtmlToText(parsed.data.reviewNote, 2000);
  }
  if (parsed.data.linkedFactCheckId !== undefined) {
    updates.linkedFactCheckId = parsed.data.linkedFactCheckId;
  }

  let previousStatus: string | undefined;
  if (hasAdminCredentials()) {
    const ref = getAdminDb().collection("triage_submissions").doc(id);
    const snap = await ref.get();
    if (!snap.exists) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    previousStatus = (snap.data() as { status?: string }).status;
    await ref.set(updates, { merge: true });
  } else {
    const found = mutateLocalStore((store) => {
      const idx = store.triageSubmissions.findIndex((r) => r.id === id);
      if (idx === -1) return false;
      previousStatus = store.triageSubmissions[idx].status;
      store.triageSubmissions[idx] = { ...store.triageSubmissions[idx], ...updates };
      return true;
    });
    if (!found) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  }

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "TRIAGE_UPDATED",
    entityType: "triage_submission",
    entityId: id,
    details: { previousStatus, newStatus: parsed.data.status ?? previousStatus },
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
  const permanent = new URL(request.url).searchParams.get("permanent") === "true";

  if (hasAdminCredentials()) {
    const ref = getAdminDb().collection("triage_submissions").doc(id);
    const snap = await ref.get();
    if (!snap.exists) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    if (permanent) {
      await ref.delete();
      await writeAuditLog({
        userId: auth.user.id,
        userEmail: auth.user.email,
        action: "TRIAGE_PERMANENTLY_DELETED",
        entityType: "triage_submission",
        entityId: id,
      });
      return NextResponse.json({ ok: true, deleted: true });
    }
    const existing = snap.data() as { status?: string; previousStatus?: string };
    const previousStatus = existing.status === "trashed" ? existing.previousStatus || "new" : existing.status || "new";
    const now = new Date().toISOString();
    await ref.set(
      { status: "trashed", previousStatus, deletedAt: now, deletedBy: auth.user.email, updatedAt: now },
      { merge: true }
    );
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "TRIAGE_MOVED_TO_TRASH",
      entityType: "triage_submission",
      entityId: id,
      details: { previousStatus },
    });
    return NextResponse.json({ ok: true, status: "trashed", previousStatus });
  }

  if (permanent) {
    const res = deleteLocalEntityPermanently("triage_submission", id);
    if (!res.ok) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "TRIAGE_PERMANENTLY_DELETED",
      entityType: "triage_submission",
      entityId: id,
    });
    return NextResponse.json({ ok: true, deleted: true });
  }

  const res = trashLocalEntity("triage_submission", id, auth.user.email);
  if (!res.ok) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "TRIAGE_MOVED_TO_TRASH",
    entityType: "triage_submission",
    entityId: id,
    details: { previousStatus: res.previousStatus },
  });
  return NextResponse.json({ ok: true, status: "trashed", previousStatus: res.previousStatus });
}
