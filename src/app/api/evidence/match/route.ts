import { NextResponse } from "next/server";
import { z } from "zod";
import { db, schema } from "@/db";
import { matchArchiveHashes } from "@/lib/phash";

const matchSchema = z.object({
  phash: z.string().trim().regex(/^[0-9a-fA-F]{16}$/).optional(),
  sha256: z.string().trim().regex(/^[0-9a-fA-F]{64}$/).optional(),
  maxDistance: z.number().int().min(0).max(32).default(16),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = matchSchema.safeParse(body);
  if (!parsed.success || (!parsed.data.phash && !parsed.data.sha256)) {
    return NextResponse.json(
      { error: "Provide a valid 16-hex dHash (phash) and/or 64-hex sha256 digest." },
      { status: 400 }
    );
  }

  const evidenceRows = await db
    .select({
      id: schema.evidenceItems.id,
      factCheckId: schema.evidenceItems.factCheckId,
      labelBn: schema.evidenceItems.labelBn,
      labelEn: schema.evidenceItems.labelEn,
      evidenceType: schema.evidenceItems.evidenceType,
      filePath: schema.evidenceItems.filePath,
      archiveUrl: schema.evidenceItems.archiveUrl,
      sha256: schema.evidenceItems.sha256,
      phash: schema.evidenceItems.phash,
      capturedAt: schema.evidenceItems.capturedAt,
      isRedacted: schema.evidenceItems.isRedacted,
    })
    .from(schema.evidenceItems);

  const factCheckRows = await db
    .select({ id: schema.factChecks.id, slug: schema.factChecks.slug, verdict: schema.factChecks.verdict, titleEn: schema.factChecks.titleEn, titleBn: schema.factChecks.titleBn })
    .from(schema.factChecks);

  const fcMap = new Map(factCheckRows.map((fc) => [fc.id, fc]));

  const matches = matchArchiveHashes(
    parsed.data.phash,
    parsed.data.sha256,
    evidenceRows,
    parsed.data.maxDistance
  ).map((m) => ({
    ...m,
    linkedFactCheck: m.item.factCheckId ? fcMap.get(m.item.factCheckId) ?? null : null,
  }));

  return NextResponse.json({
    checkedCount: evidenceRows.length,
    matches,
  });
}
