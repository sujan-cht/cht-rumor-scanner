import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireEditorialSession, verifyEditorialRequest, writeAuditLog } from "@/lib/auth";
import { getAdminDb, hasAdminCredentials } from "@/lib/firebase-admin";
import {
  getFactCheckByIdOrSlug,
  listCorrections,
  listEvidenceItems,
} from "@/lib/firestore-data";
import {
  deleteLocalEntityPermanently,
  mutateLocalStore,
  trashLocalEntity,
} from "@/lib/local-store";
import { stripHtmlToText } from "@/lib/sanitize";
import { factCheckCreateSchema } from "@/lib/validation";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const isAdmin = Boolean(await verifyEditorialRequest(request));
  const item = await getFactCheckByIdOrSlug(id, { includeTrashed: isAdmin });
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (item.status !== "published" && !isAdmin) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const [evidence, corrections] = await Promise.all([
    listEvidenceItems(item.id),
    listCorrections(item.id),
  ]);

  return NextResponse.json({ item, evidence, corrections });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await context.params;
  const existing = await getFactCheckByIdOrSlug(id, { includeTrashed: true });
  if (!existing) return NextResponse.json({ error: "Fact-check not found." }, { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = factCheckCreateSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 400 });
  }

  const d = parsed.data;
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { lastUpdatedAt: now, updatedAt: now };

  if (d.titleBn !== undefined) patch.titleBn = stripHtmlToText(d.titleBn, 300);
  if (d.titleEn !== undefined) patch.titleEn = stripHtmlToText(d.titleEn, 300);
  if (d.summaryBn !== undefined) patch.summaryBn = stripHtmlToText(d.summaryBn, 1000);
  if (d.summaryEn !== undefined) patch.summaryEn = stripHtmlToText(d.summaryEn, 1000);
  if (d.verdict !== undefined) patch.verdict = d.verdict;
  if (d.district !== undefined) patch.district = d.district;
  if (d.mediaType !== undefined) patch.mediaType = d.mediaType;
  if (d.topicTags !== undefined) patch.topicTagsJson = JSON.stringify(d.topicTags);
  if (d.platforms !== undefined) patch.platformsJson = JSON.stringify(d.platforms);
  if (d.claimedTextBn !== undefined) patch.claimedTextBn = stripHtmlToText(d.claimedTextBn, 4000);
  if (d.claimedTextEn !== undefined) patch.claimedTextEn = stripHtmlToText(d.claimedTextEn, 4000);
  if (d.factEvidenceBn !== undefined) patch.factEvidenceBn = stripHtmlToText(d.factEvidenceBn, 12000);
  if (d.factEvidenceEn !== undefined) patch.factEvidenceEn = stripHtmlToText(d.factEvidenceEn, 12000);
  if (d.competingPerspectivesBn !== undefined) {
    patch.competingPerspectivesBn = stripHtmlToText(d.competingPerspectivesBn, 6000) || null;
  }
  if (d.competingPerspectivesEn !== undefined) {
    patch.competingPerspectivesEn = stripHtmlToText(d.competingPerspectivesEn, 6000) || null;
  }
  if (d.truthLeadBn !== undefined) patch.truthLeadBn = stripHtmlToText(d.truthLeadBn, 1200) || null;
  if (d.truthLeadEn !== undefined) patch.truthLeadEn = stripHtmlToText(d.truthLeadEn, 1200) || null;
  if (d.disorderType !== undefined) patch.disorderType = d.disorderType || null;
  if (d.sevenType !== undefined) patch.sevenType = d.sevenType || null;
  if (d.manipulationTactics !== undefined) {
    patch.manipulationTacticsJson = JSON.stringify(d.manipulationTactics);
  }
  if (d.status !== undefined) patch.status = d.status;
  if (d.isFeatured !== undefined) patch.isFeatured = d.isFeatured;
  if (d.isTrending !== undefined) patch.isTrending = d.isTrending;

  const correctionRecord =
    (d.verdict && d.verdict !== existing.verdict) || d.correctionNoteBn || d.correctionNoteEn
      ? {
          id: crypto.randomUUID(),
          factCheckId: existing.id,
          factFileId: null,
          correctionType: d.verdict && d.verdict !== existing.verdict ? "verdict_change" : "update",
          noteBn: stripHtmlToText(d.correctionNoteBn || `রায় পরিবর্তন: ${existing.verdict} → ${d.verdict}`, 1500),
          noteEn: stripHtmlToText(d.correctionNoteEn || `Verdict updated: ${existing.verdict} → ${d.verdict}`, 1500),
          previousVerdict: existing.verdict,
          newVerdict: d.verdict || existing.verdict,
          editorName: auth.user.name,
          createdAt: now,
        }
      : null;

  if (hasAdminCredentials()) {
    const db = getAdminDb();
    await db.collection("fact_checks").doc(existing.id).set(patch, { merge: true });
    if (correctionRecord) {
      await db.collection("corrections").doc(correctionRecord.id).set(correctionRecord);
    }
  } else {
    mutateLocalStore((store) => {
      const idx = store.factChecks.findIndex((r) => r.id === existing.id);
      if (idx !== -1) {
        store.factChecks[idx] = { ...store.factChecks[idx], ...patch };
      }
      if (correctionRecord) {
        store.corrections.unshift(correctionRecord);
      }
    });
  }

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FACT_CHECK_UPDATED",
    entityType: "fact_check",
    entityId: existing.id,
    details: { previousVerdict: existing.verdict, newVerdict: d.verdict ?? existing.verdict, status: d.status ?? existing.status },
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
  const existing = await getFactCheckByIdOrSlug(id, { includeTrashed: true });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (hasAdminCredentials()) {
    const ref = getAdminDb().collection("fact_checks").doc(existing.id);
    if (permanent) {
      await ref.delete();
      await writeAuditLog({
        userId: auth.user.id,
        userEmail: auth.user.email,
        action: "FACT_CHECK_PERMANENTLY_DELETED",
        entityType: "fact_check",
        entityId: existing.id,
      });
      return NextResponse.json({ ok: true, deleted: true });
    }
    const previousStatus = existing.status === "trashed" ? existing.previousStatus || "published" : existing.status;
    const now = new Date().toISOString();
    await ref.set(
      { status: "trashed", previousStatus, deletedAt: now, deletedBy: auth.user.email, updatedAt: now },
      { merge: true }
    );
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "FACT_CHECK_MOVED_TO_TRASH",
      entityType: "fact_check",
      entityId: existing.id,
      details: { previousStatus },
    });
    return NextResponse.json({ ok: true, status: "trashed", previousStatus });
  }

  if (permanent) {
    deleteLocalEntityPermanently("fact_check", existing.id);
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "FACT_CHECK_PERMANENTLY_DELETED",
      entityType: "fact_check",
      entityId: existing.id,
    });
    return NextResponse.json({ ok: true, deleted: true });
  }

  const res = trashLocalEntity("fact_check", existing.id, auth.user.email);
  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FACT_CHECK_MOVED_TO_TRASH",
    entityType: "fact_check",
    entityId: existing.id,
    details: { previousStatus: res.previousStatus },
  });
  return NextResponse.json({ ok: true, status: "trashed", previousStatus: res.previousStatus });
}
