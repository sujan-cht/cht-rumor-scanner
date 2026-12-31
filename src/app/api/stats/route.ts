import { NextResponse } from "next/server";
import {
  listEvidenceItems,
  listFactChecks,
  listFactFiles,
  listFeedHits,
  listTriageSubmissions,
} from "@/lib/firestore-data";

export async function GET() {
  const [published, factFiles, evidence, triage, hits] = await Promise.all([
    listFactChecks({ includeDrafts: false }),
    listFactFiles(false),
    listEvidenceItems(),
    listTriageSubmissions("new"),
    listFeedHits(500),
  ]);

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
      for (const p of plats) byPlatform[p] = (byPlatform[p] ?? 0) + 1;
    } catch {
      // ignore
    }
  }

  return NextResponse.json({
    totals: {
      factChecks: published.length,
      factFiles: factFiles.length,
      evidenceItems: evidence.length,
      pendingTriage: triage.length,
      feedHits: hits.length,
    },
    byVerdict,
    byDistrict,
    byPlatform,
    byMediaType,
  });
}
