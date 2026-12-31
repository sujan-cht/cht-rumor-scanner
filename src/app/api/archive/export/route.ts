import { and, desc, eq, gte, like, lte, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { generateClaimReviewBundle } from "@/lib/claim-review";
import { escapeCsvCell } from "@/lib/sanitize";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const format = (searchParams.get("format") || "json").toLowerCase();
  const q = (searchParams.get("q") || "").trim();
  const district = searchParams.get("district") || "";
  const verdict = searchParams.get("verdict") || "";
  const platform = searchParams.get("platform") || "";
  const mediaType = searchParams.get("mediaType") || "";
  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";

  const conditions = [eq(schema.factChecks.status, "published")];
  if (district && district !== "all") conditions.push(eq(schema.factChecks.district, district));
  if (verdict && verdict !== "all") conditions.push(eq(schema.factChecks.verdict, verdict));
  if (mediaType && mediaType !== "all") conditions.push(eq(schema.factChecks.mediaType, mediaType));
  if (platform && platform !== "all") {
    conditions.push(like(schema.factChecks.platformsJson, `%"${platform}"%`));
  }
  if (from) conditions.push(gte(schema.factChecks.firstPublishedAt, from));
  if (to) conditions.push(lte(schema.factChecks.firstPublishedAt, `${to}T23:59:59.999Z`));
  if (q) {
    const p = `%${q}%`;
    conditions.push(
      or(
        like(schema.factChecks.titleBn, p),
        like(schema.factChecks.titleEn, p),
        like(schema.factChecks.summaryBn, p),
        like(schema.factChecks.summaryEn, p)
      )!
    );
  }

  const rows = await db
    .select()
    .from(schema.factChecks)
    .where(and(...conditions))
    .orderBy(desc(schema.factChecks.firstPublishedAt))
    .limit(500);

  if (format === "csv") {
    const headers = [
      "slug",
      "verdict",
      "district",
      "mediaType",
      "platforms",
      "claimDate",
      "firstPublishedAt",
      "lastUpdatedAt",
      "titleBn",
      "titleEn",
      "claimedTextEn",
      "authorName",
      "isDemoTemplate",
    ];
    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((r) =>
        [
          r.slug,
          r.verdict,
          r.district,
          r.mediaType,
          r.platformsJson,
          r.claimDate || "",
          r.firstPublishedAt,
          r.lastUpdatedAt,
          r.titleBn,
          r.titleEn,
          r.claimedTextEn,
          r.authorName,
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
