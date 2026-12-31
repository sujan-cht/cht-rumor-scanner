import { eq, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { generateClaimReviewJsonLd } from "@/lib/claim-review";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get("lang") === "en" ? "en" : "bn";

  const rows = await db
    .select()
    .from(schema.factChecks)
    .where(or(eq(schema.factChecks.id, id), eq(schema.factChecks.slug, id)))
    .limit(1);

  if (!rows[0]) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const fc = rows[0];
  let social: Array<{ name: string }> = [];
  let media: Array<{ name: string }> = [];
  try {
    social = JSON.parse(fc.spreadSocialJson || "[]");
    media = JSON.parse(fc.spreadMediaJson || "[]");
  } catch {
    social = [];
    media = [];
  }

  const jsonLd = generateClaimReviewJsonLd({
    slug: fc.slug,
    titleBn: fc.titleBn,
    titleEn: fc.titleEn,
    claimedTextBn: fc.claimedTextBn,
    claimedTextEn: fc.claimedTextEn,
    verdict: fc.verdict,
    claimDate: fc.claimDate,
    firstPublishedAt: fc.firstPublishedAt,
    lastUpdatedAt: fc.lastUpdatedAt,
    authorName: fc.authorName,
    spreadSources: [...social.map((s) => s.name), ...media.map((m) => m.name)].filter(Boolean),
    locale,
  });

  return new NextResponse(JSON.stringify(jsonLd, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/ld+json; charset=utf-8",
      "Content-Disposition": `attachment; filename="claimreview-${fc.slug}.json"`,
    },
  });
}
