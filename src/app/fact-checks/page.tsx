import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { VerdictBadge } from "@/components/VerdictBadge";
import { getDistrictLabel, getMediaTypeLabel } from "@/lib/constants";
import { UI_STRINGS, formatBilingualDate, t } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function FactChecksIndexPage() {
  const locale = await getServerLocale();
  const items = await db
    .select()
    .from(schema.factChecks)
    .where(eq(schema.factChecks.status, "published"))
    .orderBy(desc(schema.factChecks.firstPublishedAt));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold">
            {t(UI_STRINGS.nav.factChecks, locale)}
          </h1>
          <p className="text-muted mt-1 text-sm">
            {locale === "bn"
              ? "পার্বত্য চট্টগ্রাম সংক্রান্ত প্রকাশিত সকল যাচাই প্রতিবেদন ও ClaimReview আর্কাইভ।"
              : "All published fact-check reports for the Chittagong Hill Tracts with ClaimReview structured data."}
          </p>
        </div>
        <Link
          href="/archive"
          className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-sm font-semibold hover:border-[var(--brand-primary)]"
        >
          {t(UI_STRINGS.home.viewAllArchive, locale)}
        </Link>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article key={item.id} className="surface-card flex flex-col overflow-hidden rounded-lg">
            <Link href={`/fact-checks/${item.slug}`} className="relative block aspect-video bg-[var(--bg-subtle)]">
              <img
                src={item.coverImageUrl || "/images/cht-hills-editorial.jpg"}
                alt={locale === "bn" ? item.titleBn : item.titleEn}
                className="h-full w-full object-cover"
              />
              <div className="absolute top-2.5 left-2.5">
                <VerdictBadge verdict={item.verdict} locale={locale} size="xs" short />
              </div>
            </Link>
            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <div className="text-muted text-xs font-semibold uppercase">
                  {getDistrictLabel(item.district, locale)} • {getMediaTypeLabel(item.mediaType, locale)}
                </div>
                <h2 className="font-display mt-1.5 text-lg font-bold leading-snug">
                  <Link href={`/fact-checks/${item.slug}`} className="hover:text-[var(--brand-primary)] hover:underline">
                    {locale === "bn" ? item.titleBn : item.titleEn}
                  </Link>
                </h2>
                <p className="text-muted mt-2 line-clamp-2 text-sm">
                  {locale === "bn" ? item.summaryBn : item.summaryEn}
                </p>
              </div>
              <p className="text-muted mt-4 border-t border-[var(--border-subtle)] pt-3 text-xs">
                {formatBilingualDate(item.firstPublishedAt, locale)}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
