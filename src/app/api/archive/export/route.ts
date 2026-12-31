import { NextResponse } from "next/server";
import { generateClaimReviewBundle } from "@/lib/claim-review";
import { listFactChecks } from "@/lib/firestore-data";
import { escapeCsvCell } from "@/lib/sanitize";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const format = (searchParams.get("format") || "json").toLowerCase();

  const rows = await listFactChecks({
    includeDrafts: false,
    q: (searchParams.get("q") || "").trim(),
    district: searchParams.get("district") || "",
    verdict: searchParams.get("verdict") || "",
    platform: searchParams.get("platform") || "",
    mediaType: searchParams.get("mediaType") || "",
    topic: searchParams.get("topic") || "",
    from: searchParams.get("from") || "",
    to: searchParams.get("to") || "",
  });

  if (format === "csv") {
    const headers = [
      "slug", "verdict", "district", "mediaType", "platforms",
      "claimDate", "firstPublishedAt", "lastUpdatedAt",
      "titleBn", "titleEn", "claimedTextEn", "authorName", "isDemoTemplate",
    ];
    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((r) =>
        [
          r.slug, r.verdict, r.district, r.mediaType, r.platformsJson,
          r.claimDate || "", r.firstPublishedAt, r.lastUpdatedAt,
          r.titleBn, r.titleEn, r.claimedTextEn, r.authorName,
          r.isDemoTemplate ? "true" : "false",
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];
    return new NextResponse(lines.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="cht-rumor-scanner-archive.csv"',
      },
    });
  }

  if (format === "jsonld") {
    const origin = new URL(request.url).origin;
    const bundle = generateClaimReviewBundle(
      rows.map((fc) => {
        let social: Array<{ name: string }> = [];
        let media: Array<{ name: string }> = [];
        try {
          social = JSON.parse(fc.spreadSocialJson || "[]");
          media = JSON.parse(fc.spreadMediaJson || "[]");
        } catch {
          social = [];
          media = [];
        }
        return {
          slug: fc.slug,
          titleBn: fc.titleBn,
          titleEn: fc.titleEn,
          claimedTextBn: fc.claimedTextBn,
          claimedTextEn: fc.claimedTextEn,
          verdict: fc.verdict,
          claimDate: fc.claimDate,
          firstPublishedAt: fc.firstPublishedAt,
          lastUpdatedAt: fc.lastUpdatedAt,
          spreadSources: [...social.map((s) => s.name), ...media.map((m) => m.name)],
          siteUrl: process.env.NEXT_PUBLIC_SITE_URL || origin,
          locale: "bn",
        };
      })
    );
    return new NextResponse(JSON.stringify(bundle, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/ld+json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="cht-rumor-scanner-claimreviews.jsonld"',
      },
    });
  }

  return new NextResponse(
    JSON.stringify({ exportedAt: new Date().toISOString(), count: rows.length, items: rows }, null, 2),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="cht-rumor-scanner-archive.json"',
      },
    }
  );
}
