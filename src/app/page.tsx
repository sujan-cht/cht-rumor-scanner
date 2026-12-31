import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  FileStack,
  FlaskConical,
  Info,
  MapPin,
  Radar,
  SearchCheck,
  Send,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { QuickCheckBar } from "@/components/QuickCheckBar";
import { StatsCharts } from "@/components/StatsCharts";
import { VerdictBadge } from "@/components/VerdictBadge";
import {
  TOPIC_FILTERS,
  getDistrictLabel,
  getMediaTypeLabel,
} from "@/lib/constants";
import {
  listEvidenceItems,
  listFactChecks,
  listFactFileItems,
  listFactFiles,
  listTriageSubmissions,
} from "@/lib/firestore-data";
import { UI_STRINGS, formatBilingualDate, t } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const locale = await getServerLocale();

  const [allPublished, factFiles, ffItems, evidence, pendingTriageRows] =
    await Promise.all([
      listFactChecks({ includeDrafts: false }),
      listFactFiles(false),
      listFactFileItems(),
      listEvidenceItems(),
      listTriageSubmissions("new"),
    ]);

  const factChecks = allPublished.slice(0, 9);
  const ffCountMap = new Map<string, number>();
  for (const it of ffItems) {
    ffCountMap.set(it.factFileId, (ffCountMap.get(it.factFileId) ?? 0) + 1);
  }

  const byVerdict: Record<string, number> = {};
  const byDistrict: Record<string, number> = {};
  const byPlatform: Record<string, number> = {};

  for (const row of allPublished) {
    byVerdict[row.verdict] = (byVerdict[row.verdict] ?? 0) + 1;
    byDistrict[row.district] = (byDistrict[row.district] ?? 0) + 1;
    try {
      const plats = JSON.parse(row.platformsJson || "[]") as string[];
      for (const p of plats) byPlatform[p] = (byPlatform[p] ?? 0) + 1;
    } catch {
      // ignore
    }
  }

  const heroEntry = factChecks[0] ?? null;
  const gridEntries = factChecks.slice(1, 7);
  const trendingItems = factChecks.filter((f) => f.isTrending).slice(0, 5);
  const tickerList = trendingItems.length > 0 ? trendingItems : factChecks.slice(0, 4);

  const quickActions = [
    { href: "/scanner?tab=analyze", icon: ShieldAlert, bn: "বিদ্বেষ ও গুজব বিশ্লেষক", en: "Claim Analyzer" },
    { href: "/scanner?tab=feeds", icon: Radar, bn: "লাইভ ফিড মনিটর", en: "Live Feeds" },
    { href: "/scanner?tab=image", icon: SearchCheck, bn: "ফটোকার্ড ল্যাব", en: "Image Lab" },
    { href: "/submit", icon: Send, bn: "অ্যাডমিনকে জানান", en: "Report Tip" },
    { href: "/diy", icon: BookOpenCheck, bn: "হ্যান্ডবুক / DIY", en: "Handbook" },
    { href: "/fact-files", icon: FileStack, bn: "ফ্যাক্ট ফাইল", en: "Fact Files" },
  ];

  return (
    <div>
      {/* Sticky Breaking / Trending Ticker */}
      <div className="ticker-bar border-b border-[var(--border-subtle)] bg-[#0f4c5c] text-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 overflow-hidden px-4 py-2 sm:px-6">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded bg-red-700 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-white">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            {t(UI_STRINGS.home.trendingLabel, locale)}
          </span>
          <div className="relative min-w-0 flex-1 overflow-hidden">
            <div className="ticker-track flex items-center gap-8 text-xs font-medium sm:text-sm">
              {[...tickerList, ...tickerList].map((item, idx) => (
                <Link
                  key={`${item.id}-${idx}`}
                  href={`/fact-checks/${item.slug}`}
                  className="inline-flex items-center gap-2 whitespace-nowrap text-white/95 hover:text-white hover:underline"
                >
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-300" aria-hidden="true" />
                  <span>{locale === "bn" ? item.titleBn : item.titleEn}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-8 px-3.5 py-5 sm:space-y-10 sm:px-6 sm:py-8">
        {/* Native App-Like Quick-Check Bar */}
        <QuickCheckBar />

        {/* Horizontal Snap Quick-Action Pills */}
        <nav aria-label={locale === "bn" ? "দ্রুত টুলস" : "Quick app actions"} className="scrollbar-none -mx-3.5 flex gap-2 overflow-x-auto px-3.5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.href}
                href={act.href}
                className="app-card inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition hover:border-[var(--brand-primary)] active:scale-[0.97] sm:text-sm"
              >
                <Icon className="brand-text h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">{locale === "bn" ? act.bn : act.en}</span>
              </Link>
            );
          })}
        </nav>

        <div className="surface-subtle flex items-start gap-3 rounded-xl px-4 py-2.5 text-xs sm:text-sm">
          <Info className="brand-text mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="text-muted">{t(UI_STRINGS.home.demoNotice, locale)}</p>
        </div>

        {/* Hero Lead Fact-Check + Scanner Lab Summary */}
        <section className="grid gap-6 lg:grid-cols-12">
          {heroEntry && (
            <article className="surface-card group overflow-hidden rounded-xl lg:col-span-8">
              <div className="grid md:grid-cols-12">
                <div className="relative aspect-video overflow-hidden bg-[var(--bg-subtle)] md:col-span-6 md:aspect-auto">
                  <img
                    src={heroEntry.coverImageUrl || "/images/cht-hills-editorial.jpg"}
                    alt={locale === "bn" ? heroEntry.titleBn : heroEntry.titleEn}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <VerdictBadge verdict={heroEntry.verdict} locale={locale} size="sm" />
                  </div>
                </div>
                <div className="flex flex-col justify-between p-5 sm:p-6 md:col-span-6">
                  <div>
                    <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span className="brand-text uppercase tracking-wider">
                        {t(UI_STRINGS.home.heroKicker, locale)}
                      </span>
                      <span className="text-muted" aria-hidden="true">•</span>
                      <span className="text-muted inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {getDistrictLabel(heroEntry.district, locale)}
                      </span>
                    </div>
                    <h1 className="font-display text-2xl font-bold leading-snug sm:text-3xl">
                      <Link
                        href={`/fact-checks/${heroEntry.slug}`}
                        className="hover:text-[var(--brand-primary)] hover:underline"
                      >
                        {locale === "bn" ? heroEntry.titleBn : heroEntry.titleEn}
                      </Link>
                    </h1>
                    <p className="text-muted mt-3 line-clamp-3 text-sm leading-relaxed">
                      {locale === "bn" ? heroEntry.summaryBn : heroEntry.summaryEn}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
                    <span className="text-muted">
                      {formatBilingualDate(heroEntry.firstPublishedAt, locale)} •{" "}
                      {getMediaTypeLabel(heroEntry.mediaType, locale)}
                    </span>
                    <Link
                      href={`/fact-checks/${heroEntry.slug}`}
                      className="brand-text inline-flex items-center gap-1 font-bold hover:underline"
                    >
                      {locale === "bn" ? "সম্পূর্ণ যাচাই পড়ুন" : "Read full verification"}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          )}

          <aside className="surface-card flex flex-col justify-between rounded-xl p-6 lg:col-span-4">
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#0f4c5c] text-white">
                <FlaskConical className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="font-display mt-4 text-xl font-bold">
                {locale === "bn" ? "ফরেনসিক স্ক্যানার ল্যাব" : "Forensic Scanner Lab"}
              </h2>
              <p className="text-muted mt-2 text-sm leading-relaxed">
                {locale === "bn"
                  ? "কোনো এপিআই কি ছাড়াই লাইভ RSS/GDELT মনিটর, EXIF/C2PA মেটাডেটা, ELA বিশ্লেষণ, ভিডিও কিফ্রেম ও RDAP ডোমেইন যাচাই করুন।"
                  : "Zero-key live RSS/GDELT monitoring, client-side EXIF/C2PA inspection, ELA heatmaps, video keyframe extraction, redaction studio, and RDAP domain age checks."}
              </p>
              <dl className="mt-5 grid grid-cols-2 gap-3 text-center">
                <div className="surface-subtle rounded-lg p-2.5">
                  <dt className="text-muted text-[11px] font-semibold">
                    {t(UI_STRINGS.home.totalChecks, locale)}
                  </dt>
                  <dd className="font-display text-xl font-bold">{allPublished.length}</dd>
                </div>
                <div className="surface-subtle rounded-lg p-2.5">
                  <dt className="text-muted text-[11px] font-semibold">
                    {t(UI_STRINGS.home.totalFactFiles, locale)}
                  </dt>
                  <dd className="font-display text-xl font-bold">{factFiles.length}</dd>
                </div>
                <div className="surface-subtle rounded-lg p-2.5">
                  <dt className="text-muted text-[11px] font-semibold">
                    {t(UI_STRINGS.home.totalEvidence, locale)}
                  </dt>
                  <dd className="font-display text-xl font-bold">{evidence.length}</dd>
                </div>
                <div className="surface-subtle rounded-lg p-2.5">
                  <dt className="text-muted text-[11px] font-semibold">
                    {t(UI_STRINGS.home.pendingTriage, locale)}
                  </dt>
                  <dd className="font-display text-xl font-bold">{pendingTriageRows.length}</dd>
                </div>
              </dl>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href="/scanner"
                className="brand-bg inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-4 py-2.5 text-sm font-bold transition hover:opacity-90"
              >
                <SearchCheck className="h-4 w-4" aria-hidden="true" />
                {t(UI_STRINGS.home.openScanner, locale)}
              </Link>
              <Link
                href="/submit"
                className="inline-flex items-center justify-center rounded-md border border-[var(--border-subtle)] px-3 py-2.5 text-sm font-semibold hover:bg-[var(--bg-subtle)]"
              >
                {t(UI_STRINGS.nav.submitTip, locale)}
              </Link>
            </div>
          </aside>
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">
              {t(UI_STRINGS.home.exploreTopics, locale)}
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {TOPIC_FILTERS.map((f) => {
              const href =
                f.kind === "district"
                  ? `/archive?district=${f.key}`
                  : `/archive?topic=${f.key}`;
              return (
                <Link
                  key={f.key}
                  href={href}
                  className="surface-card inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] sm:text-sm"
                >
                  {f.kind === "district" && (
                    <MapPin className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                  )}
                  <span>{locale === "bn" ? f.labelBn : f.labelEn}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <div className="mb-5 flex items-end justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <h2 className="font-display text-2xl font-bold">
              {t(UI_STRINGS.home.latestFactChecks, locale)}
            </h2>
            <Link href="/fact-checks" className="brand-text inline-flex items-center gap-1 text-sm font-semibold hover:underline">
              {t(UI_STRINGS.home.viewAll, locale)}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {gridEntries.map((item) => (
              <article key={item.id} className="surface-card group flex flex-col overflow-hidden rounded-lg">
                <Link href={`/fact-checks/${item.slug}`} className="relative block aspect-video overflow-hidden bg-[var(--bg-subtle)]">
                  <img
                    src={item.coverImageUrl || "/images/factfile-dossier.jpg"}
                    alt={locale === "bn" ? item.titleBn : item.titleEn}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute top-2.5 left-2.5">
                    <VerdictBadge verdict={item.verdict} locale={locale} size="xs" short />
                  </div>
                </Link>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="text-muted mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide">
                      <span>{getDistrictLabel(item.district, locale)}</span>
                      <span aria-hidden="true">•</span>
                      <span>{getMediaTypeLabel(item.mediaType, locale)}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold leading-snug">
                      <Link
                        href={`/fact-checks/${item.slug}`}
                        className="hover:text-[var(--brand-primary)] hover:underline"
                      >
                        {locale === "bn" ? item.titleBn : item.titleEn}
                      </Link>
                    </h3>
                    <p className="text-muted mt-2 line-clamp-2 text-xs leading-relaxed sm:text-sm">
                      {locale === "bn" ? item.summaryBn : item.summaryEn}
                    </p>
                  </div>
                  <div className="text-muted mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
                    <span>{formatBilingualDate(item.firstPublishedAt, locale)}</span>
                    {item.isDemoTemplate && (
                      <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-bold">
                        DEMO
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
            <div>
              <h2 className="font-display flex items-center gap-2 text-2xl font-bold">
                <FileStack className="brand-text h-6 w-6" aria-hidden="true" />
                {t(UI_STRINGS.home.featuredFactFiles, locale)}
              </h2>
              <p className="text-muted text-sm">{t(UI_STRINGS.home.featuredFactFilesSub, locale)}</p>
            </div>
            <Link href="/fact-files" className="brand-text inline-flex items-center gap-1 text-sm font-semibold hover:underline">
              {t(UI_STRINGS.home.viewAll, locale)}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="flex gap-5 overflow-x-auto pb-3 snap-x snap-proximity">
            {factFiles.map((ff) => (
              <article
                key={ff.id}
                className="surface-card flex min-w-[300px] max-w-[420px] shrink-0 snap-start flex-col overflow-hidden rounded-lg sm:min-w-[380px]"
              >
                <div className="relative aspect-[16/9] bg-[var(--bg-subtle)]">
                  <img
                    src={ff.coverImageUrl || "/images/factfile-dossier.jpg"}
                    alt={locale === "bn" ? ff.titleBn : ff.titleEn}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-3 left-3 rounded bg-[#0f4c5c] px-2.5 py-1 text-xs font-bold text-white">
                    {ffCountMap.get(ff.id) ?? 0} {t(UI_STRINGS.entry.entriesCount, locale)}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="text-muted text-xs font-semibold uppercase tracking-wide">
                      {getDistrictLabel(ff.district, locale)} • {formatBilingualDate(ff.lastUpdatedAt, locale)}
                    </div>
                    <h3 className="font-display mt-1.5 text-lg font-bold leading-snug">
                      <Link href={`/fact-files/${ff.slug}`} className="hover:text-[var(--brand-primary)] hover:underline">
                        {locale === "bn" ? ff.titleBn : ff.titleEn}
                      </Link>
                    </h3>
                    <p className="text-muted mt-2 line-clamp-2 text-sm">
                      {locale === "bn" ? ff.subtitleBn : ff.subtitleEn}
                    </p>
                  </div>
                  <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                    <Link href={`/fact-files/${ff.slug}`} className="brand-text inline-flex items-center gap-1 text-sm font-bold hover:underline">
                      {locale === "bn" ? "ডসিয়ার খুলুন" : "Open living dossier"}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-5 flex items-end justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <h2 className="font-display flex items-center gap-2 text-2xl font-bold">
              <BarChart3 className="brand-text h-6 w-6" aria-hidden="true" />
              {t(UI_STRINGS.home.statsSnapshot, locale)}
            </h2>
            <Link href="/analytics" className="brand-text inline-flex items-center gap-1 text-sm font-semibold hover:underline">
              {t(UI_STRINGS.home.viewFullAnalytics, locale)}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <StatsCharts byVerdict={byVerdict} byPlatform={byPlatform} byDistrict={byDistrict} locale={locale} compact />
        </section>
      </div>
    </div>
  );
}
