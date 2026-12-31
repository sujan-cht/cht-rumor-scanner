import crypto from "node:crypto";
import { desc, eq, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { stripHtmlToText } from "@/lib/sanitize";
import { factCheckCreateSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const rows = await db
    .select()
    .from(schema.factChecks)
    .where(or(eq(schema.factChecks.id, id), eq(schema.factChecks.slug, id)))
    .limit(1);

  if (!rows[0]) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const evidence = await db
    .select()
    .from(schema.evidenceItems)
    .where(eq(schema.evidenceItems.factCheckId, rows[0].id));

  const correctionLogs = await db
    .select()
    .from(schema.corrections)
    .where(eq(schema.corrections.factCheckId, rows[0].id))
    .orderBy(desc(schema.corrections.createdAt));

  return NextResponse.json({
    item: rows[0],
    evidence,
    corrections: correctionLogs,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireEditorialSession(request, ["admin", "editor"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const existingRows = await db
    .select()
    .from(schema.factChecks)
    .where(or(eq(schema.factChecks.id, id), eq(schema.factChecks.slug, id)))
    .limit(1);

  if (!existingRows[0]) {
    return NextResponse.json({ error: "Fact-check not found." }, { status: 404 });
  }
  const existing = existingRows[0];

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

  await db
    .update(schema.factChecks)
    .set({
      ...(d.titleBn !== undefined ? { titleBn: stripHtmlToText(d.titleBn, 300) } : {}),
      ...(d.titleEn !== undefined ? { titleEn: stripHtmlToText(d.titleEn, 300) } : {}),
      ...(d.summaryBn !== undefined ? { summaryBn: stripHtmlToText(d.summaryBn, 1000) } : {}),
      ...(d.summaryEn !== undefined ? { summaryEn: stripHtmlToText(d.summaryEn, 1000) } : {}),
      ...(d.verdict !== undefined ? { verdict: d.verdict } : {}),
      ...(d.district !== undefined ? { district: d.district } : {}),
      ...(d.mediaType !== undefined ? { mediaType: d.mediaType } : {}),
      ...(d.topicTags !== undefined ? { topicTagsJson: JSON.stringify(d.topicTags) } : {}),
      ...(d.platforms !== undefined ? { platformsJson: JSON.stringify(d.platforms) } : {}),
      ...(d.claimedTextBn !== undefined ? { claimedTextBn: stripHtmlToText(d.claimedTextBn, 4000) } : {}),
      ...(d.claimedTextEn !== undefined ? { claimedTextEn: stripHtmlToText(d.claimedTextEn, 4000) } : {}),
      ...(d.factEvidenceBn !== undefined ? { factEvidenceBn: stripHtmlToText(d.factEvidenceBn, 12000) } : {}),
      ...(d.factEvidenceEn !== undefined ? { factEvidenceEn: stripHtmlToText(d.factEvidenceEn, 12000) } : {}),
      ...(d.competingPerspectivesBn !== undefined
        ? { competingPerspectivesBn: stripHtmlToText(d.competingPerspectivesBn, 6000) || null }
        : {}),
      ...(d.competingPerspectivesEn !== undefined
        ? { competingPerspectivesEn: stripHtmlToText(d.competingPerspectivesEn, 6000) || null }
        : {}),
      ...(d.status !== undefined ? { status: d.status } : {}),
      ...(d.isFeatured !== undefined ? { isFeatured: d.isFeatured } : {}),
      ...(d.isTrending !== undefined ? { isTrending: d.isTrending } : {}),
      lastUpdatedAt: now,
      updatedAt: now,
    })
    .where(eq(schema.factChecks.id, existing.id));

  if ((d.verdict && d.verdict !== existing.verdict) || d.correctionNoteBn || d.correctionNoteEn) {
    await db.insert(schema.corrections).values({
      id: crypto.randomUUID(),
      factCheckId: existing.id,
      correctionType: d.verdict && d.verdict !== existing.verdict ? "verdict_change" : "update",
      noteBn: stripHtmlToText(
        d.correctionNoteBn || `রায় পরিবর্তন: ${existing.verdict} → ${d.verdict}`,
        1500
      ),
      noteEn: stripHtmlToText(
        d.correctionNoteEn || `Verdict updated: ${existing.verdict} → ${d.verdict}`,
        1500
      ),
      previousVerdict: existing.verdict,
      newVerdict: d.verdict || existing.verdict,
      editorName: auth.user.name,
      createdAt: now,
    });
  }

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FACT_CHECK_UPDATED",
    entityType: "fact_check",
    entityId: existing.id,
    details: { previousVerdict: existing.verdict, newVerdict: d.verdict ?? existing.verdict },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireEditorialSession(request, ["admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { id } = await context.params;
  await db.delete(schema.factChecks).where(or(eq(schema.factChecks.id, id), eq(schema.factChecks.slug, id)));
  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FACT_CHECK_DELETED",
    entityType: "fact_check",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
