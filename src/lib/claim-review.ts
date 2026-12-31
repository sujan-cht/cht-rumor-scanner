import { getVerdictMeta, type Locale } from "./constants";

export interface ClaimReviewInput {
  slug: string;
  titleBn: string;
  titleEn: string;
  claimedTextBn: string;
  claimedTextEn: string;
  verdict: string;
  claimDate?: string | null;
  firstPublishedAt: string;
  lastUpdatedAt?: string | null;
  authorName?: string | null;
  spreadSources?: string[];
  siteUrl?: string;
  locale?: Locale;
}

export interface ClaimReviewJsonLd {
  "@context": "https://schema.org";
  "@type": "ClaimReview";
  url: string;
  datePublished: string;
  dateModified?: string;
  claimReviewed: string;
  author: {
    "@type": "Organization";
    name: string;
    url: string;
  };
  itemReviewed: {
    "@type": "Claim";
    datePublished?: string;
    appearance?: Array<{ "@type": "CreativeWork"; name: string }>;
    author: {
      "@type": "Organization";
      name: string;
    };
  };
  reviewRating: {
    "@type": "Rating";
    ratingValue: number;
    bestRating: 5;
    worstRating: 1;
    alternateName: string;
  };
  headline: string;
  inLanguage: "bn" | "en";
}

export function generateClaimReviewJsonLd(input: ClaimReviewInput): ClaimReviewJsonLd {
  const siteUrl = (
    input.siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  const locale = input.locale ?? "bn";
  const verdict = getVerdictMeta(input.verdict);
  const headline = locale === "en" ? input.titleEn : input.titleBn;
  const claimReviewed = (
    locale === "en"
      ? input.claimedTextEn || input.titleEn
      : input.claimedTextBn || input.titleBn
  ).slice(0, 500);

  const primarySource =
    input.spreadSources && input.spreadSources.length > 0
      ? input.spreadSources[0]
      : "Social Media / Online Sources";

  const entry: ClaimReviewJsonLd = {
    "@context": "https://schema.org",
    "@type": "ClaimReview",
    url: `${siteUrl}/fact-checks/${encodeURIComponent(input.slug)}`,
    datePublished: new Date(input.firstPublishedAt).toISOString(),
    ...(input.lastUpdatedAt
      ? { dateModified: new Date(input.lastUpdatedAt).toISOString() }
      : {}),
    claimReviewed,
    author: {
      "@type": "Organization",
      name: "CHT Rumor Scanner",
      url: siteUrl,
    },
    itemReviewed: {
      "@type": "Claim",
      ...(input.claimDate ? { datePublished: input.claimDate } : {}),
      ...(input.spreadSources && input.spreadSources.length > 0
        ? {
            appearance: input.spreadSources.slice(0, 5).map((src) => ({
              "@type": "CreativeWork" as const,
              name: src,
            })),
          }
        : {}),
      author: {
        "@type": "Organization",
        name: primarySource,
      },
    },
    reviewRating: {
      "@type": "Rating",
      ratingValue: verdict.schemaRatingValue,
      bestRating: 5,
      worstRating: 1,
      alternateName: verdict.schemaAlternateName,
    },
    headline,
    inLanguage: locale,
  };

  return entry;
}

export function generateClaimReviewBundle(items: ClaimReviewInput[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "CHT Rumor Scanner — ClaimReview Export Bundle",
    dateGenerated: new Date().toISOString(),
    numberOfItems: items.length,
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      item: generateClaimReviewJsonLd(item),
    })),
  };
}
