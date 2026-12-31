import { NextResponse } from "next/server";
import { verifyEditorialRequest } from "@/lib/auth";
import { generateClaimReviewJsonLd } from "@/lib/claim-review";
import { getFactCheckByIdOrSlug } from "@/lib/firestore-data";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get("lang") === "en" ? "en" : "bn";

  const fc = await getFactCheckByIdOrSlug(id);
  if (!fc || (fc.status !== "published" && !(await verifyEditorialRequest(request)))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let social: Array<{ name: string }> = [];
  let media: Array<{ name: string }> = [];
  try {
    social = JSON.parse(fc.spreadSocialJson || "[]");
    media = JSON.parse(fc.spreadMediaJson || "[]");
  } catch {
    social = [];
    media = [];
  }

  const origin = new URL(request.url).origin;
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
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || origin,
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
