import { notFound } from "next/navigation";
import Link from "next/link";
import { asc, eq, or } from "drizzle-orm";
import { Clock, FileStack, Link2, MapPin } from "lucide-react";
import { db, schema } from "@/db";
import { PrintBriefButton } from "@/components/PrintBriefButton";
import { VerdictBadge } from "@/components/VerdictBadge";
import { getDistrictLabel } from "@/lib/constants";
import { UI_STRINGS, formatBilingualDateTime, t } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function FactFileDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getServerLocale();

  const rows = await db
    .select()
    .from(schema.factFiles)
    .where(or(eq(schema.factFiles.slug, slug), eq(schema.factFiles.id, slug)))
    .limit(1);

  const ff = rows[0];
  if (!ff) notFound();

  const items = await db
    .select()
    .from(schema.factFileItems)
    .where(eq(schema.factFileItems.factFileId, ff.id))
    .orderBy(asc(schema.factFileItems.entryNumber));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="no-print text-muted mb-5 text-xs">
        <Link href="/" className="hover:underline">{t(UI_STRINGS.nav.home, locale)}</Link>
        <span className="mx-2">/</span>
        <Link href="/fact-files" className="hover:underline">{t(UI_STRINGS.nav.factFiles, locale)}</Link>
        <span className="mx-2">/</span>
        <span className="text-[var(--ink-primary)]">{ff.slug}</span>
      </nav>

      {/* Dossier Header */}
      <header className="surface-card overflow-hidden rounded-xl">
        {ff.coverImageUrl && (
          <img
            src={ff.coverImageUrl}
            alt={locale === "bn" ? ff.titleBn : ff.titleEn}
            className="h-56 w-full object-cover sm:h-72"
          />
        )}
        <div className="space-y-4 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="inline-flex items-center gap-1 rounded bg-[#0f4c5c] px-2.5 py-1 text-white">
              <FileStack className="h-3.5 w-3.5" aria-hidden="true" />
              {locale === "bn" ? "চলমান ফ্যাক্ট ফাইল" : "Living Fact File"}
            </span>
            <span className="surface-subtle inline-flex items-center gap-1 rounded px-2.5 py-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {getDistrictLabel(ff.district, locale)}
            </span>
            {ff.isDemoTemplate && (
              <span className="rounded border border-amber-600/40 bg-amber-500/10 px-2.5 py-1 text-amber-800 dark:text-amber-300">
                {t(UI_STRINGS.entry.demoTemplateBadge, locale)}
              </span>
            )}
          </div>

          <h1 className="font-display text-3xl font-bold leading-snug sm:text-4xl">
            {locale === "bn" ? ff.titleBn : ff.titleEn}
          </h1>
          <p className="text-muted text-base leading-relaxed">
            {locale === "bn" ? ff.incidentSummaryBn : ff.incidentSummaryEn}
          </p>

          <div className="surface-subtle flex flex-wrap items-center justify-between gap-3 rounded-lg p-4 text-xs">
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 font-semibold">
                <Clock className="brand-text h-4 w-4" aria-hidden="true" />
                {t(UI_STRINGS.entry.lastUpdated, locale)}: {formatBilingualDateTime(ff.lastUpdatedAt, locale)}
              </p>
              {(ff.lastChangelogNoteBn || ff.lastChangelogNoteEn) && (
                <p className="text-muted">
                  <strong>{t(UI_STRINGS.entry.changelogLabel, locale)}:</strong>{" "}
                  {locale === "bn" ? ff.lastChangelogNoteBn : ff.lastChangelogNoteEn}
                </p>
              )}
            </div>
            <PrintBriefButton />
          </div>
        </div>
      </header>

      {/* Jump Index */}
      <nav
        aria-label={locale === "bn" ? "ফ্যাক্ট ফাইল সূচি" : "Dossier entry index"}
        className="surface-card mt-6 rounded-xl p-5"
      >
        <h2 className="font-display mb-3 text-sm font-bold uppercase tracking-wider">
          {locale === "bn" ? "এই ডসিয়ারের এন্ট্রিসমূহ" : "Entries in This Dossier"} ({items.length})
        </h2>
        <ol className="grid gap-2 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.anchorSlug}`}
                className="surface-subtle flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm hover:border-[var(--brand-primary)]"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#0f4c5c] dark:text-[#4fb3bf]">
                    {item.entryNumber}
                  </span>
                  <span className="truncate font-semibold">
                    {locale === "bn" ? item.titleBn : item.titleEn}
                  </span>
                </span>
                <VerdictBadge verdict={item.miniVerdict} locale={locale} size="xs" short />
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* Numbered Rolling Entries */}
      <div className="mt-8 space-y-6">
        {items.map((item) => {
          let socialList: string[] = [];
          let mediaList: string[] = [];
          try {
            socialList = JSON.parse(item.spreadSocialJson || "[]");
            mediaList = JSON.parse(item.spreadMediaJson || "[]");
          } catch {
            socialList = [];
          }
          const competing =
            locale === "bn"
              ? item.competingPerspectivesBn
              : item.competingPerspectivesEn;

          return (
            <section
              key={item.id}
              id={item.anchorSlug}
              className="surface-card scroll-mt-28 rounded-xl p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div className="flex items-start gap-3">
                  <span className="font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#0f4c5c] text-lg font-bold text-white">
                    {item.entryNumber}
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-bold leading-snug">
                      {locale === "bn" ? item.titleBn : item.titleEn}
                    </h2>
                    <p className="text-muted mt-0.5 text-xs">
                      {formatBilingualDateTime(item.updatedAt, locale)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <VerdictBadge verdict={item.miniVerdict} locale={locale} size="sm" />
                  <a
                    href={`#${item.anchorSlug}`}
                    aria-label={locale === "bn" ? "এই এন্ট্রির লিংক" : "Anchor link to this entry"}
                    className="no-print text-muted rounded p-1.5 hover:bg-[var(--bg-subtle)]"
                  >
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="surface-subtle rounded-lg p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-red-700 dark:text-red-400">
                    {t(UI_STRINGS.entry.whatIsClaimed, locale)}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed">
                    {locale === "bn" ? item.claimedBn : item.claimedEn}
                  </p>
                  {(socialList.length > 0 || mediaList.length > 0) && (
                    <div className="text-muted mt-3 border-t border-[var(--border-subtle)] pt-2 text-xs">
                      <strong>{t(UI_STRINGS.entry.whoIsSpreading, locale)}:</strong>{" "}
                      {[...socialList, ...mediaList].join(", ")}
                    </div>
                  )}
                </div>

                <div className="surface-subtle rounded-lg p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-400">
                    {t(UI_STRINGS.entry.theFact, locale)}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed">
                    {locale === "bn" ? item.factBn : item.factEn}
                  </p>
                </div>
              </div>

              {competing && (
                <div className="surface-subtle mt-4 rounded-lg p-4 text-sm">
                  <h3 className="text-xs font-bold uppercase tracking-wide">
                    {t(UI_STRINGS.entry.competingPerspectives, locale)}
                  </h3>
                  <p className="mt-1.5 leading-relaxed">{competing}</p>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
