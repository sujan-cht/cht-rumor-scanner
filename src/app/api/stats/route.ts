import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";

export async function GET() {
  const published = await db
    .select({
      verdict: schema.factChecks.verdict,
      district: schema.factChecks.district,
      mediaType: schema.factChecks.mediaType,
      platformsJson: schema.factChecks.platformsJson,
      firstPublishedAt: schema.factChecks.firstPublishedAt,
    })
    .from(schema.factChecks)
    .where(eq(schema.factChecks.status, "published"));

  const [{ factFileCount }] = await db
    .select({ factFileCount: sql<number>`count(*)` })
    .from(schema.factFiles);
  const [{ evidenceCount }] = await db
    .select({ evidenceCount: sql<number>`count(*)` })
    .from(schema.evidenceItems);
  const [{ triageCount }] = await db
    .select({ triageCount: sql<number>`count(*)` })
    .from(schema.triageSubmissions)
    .where(eq(schema.triageSubmissions.status, "new"));
  const [{ feedHitCount }] = await db
    .select({ feedHitCount: sql<number>`count(*)` })
    .from(schema.feedHits);

  const byVerdict: Record<string, number> = {};
  const byDistrict: Record<string, number> = {};
  const byPlatform: Record<string, number> = {};
  const byMediaType: Record<string, number> = {};

  for (const row of published) {
    byVerdict[row.verdict] = (byVerdict[row.verdict] ?? 0) + 1;
    byDistrict[row.district] = (byDistrict[row.district] ?? 0) + 1;
    byMediaType[row.mediaType] = (byMediaType[row.mediaType] ?? 0) + 1;
    try {
      const plats = JSON.parse(row.platformsJson || "[]") as string[];
      for (const p of plats) {
        byPlatform[p] = (byPlatform[p] ?? 0) + 1;
      }
    } catch {
      // ignore invalid json
    }
  }

  return NextResponse.json({
    totals: {
      factChecks: published.length,
      factFiles: Number(factFileCount ?? 0),
      evidenceItems: Number(evidenceCount ?? 0),
      pendingTriage: Number(triageCount ?? 0),
      feedHits: Number(feedHitCount ?? 0),
    },
    byVerdict,
    byDistrict,
    byPlatform,
    byMediaType,
  });
}
