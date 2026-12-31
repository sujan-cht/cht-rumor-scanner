import { notFound } from "next/navigation";
import Link from "next/link";
import { desc, eq, or } from "drizzle-orm";
import {
  Archive,
  Calendar,
  Download,
  ExternalLink,
  History,
  MapPin,
  Scale,
  Share2,
  ShieldAlert,
} from "lucide-react";
import { db, schema } from "@/db";
import { PrintBriefButton } from "@/components/PrintBriefButton";
import { VerdictBadge } from "@/components/VerdictBadge";
import { generateClaimReviewJsonLd } from "@/lib/claim-review";
import {
  getDistrictLabel,
  getMediaTypeLabel,
  getPlatformLabel,
} from "@/lib/constants";
import {
  UI_STRINGS,
  formatBilingualDate,
  formatBilingualDateTime,
  t,
} from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";
import { safeHref, safeJsonForScriptTag } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

interface SpreaderEntry {
  name: string;
  platform?: string;
  url?: string;
  archiveUrl?: string;
}

export default async function FactCheckDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getServerLocale();

  const rows = await db
    .select()
    .from(schema.factChecks)
    .where(or(eq(schema.factChecks.slug, slug), eq(schema.factChecks.id, slug)))
    .limit(1);

  const fc = rows[0];
  if (!fc) notFound();

  const evidence = await db
    .select()
    .from(schema.evidenceItems)
    .where(eq(schema.evidenceItems.factCheckId, fc.id));

  const correctionLogs = await db
    .select()
    .from(schema.corrections)
    .where(eq(schema.corrections.factCheckId, fc.id))
    .orderBy(desc(schema.corrections.createdAt));

  let platforms: string[] = [];
  let spreadSocial: SpreaderEntry[] = [];
  let spreadMedia: SpreaderEntry[] = [];
  try {
    platforms = JSON.parse(fc.platformsJson || "[]");
    spreadSocial = JSON.parse(fc.spreadSocialJson || "[]");
    spreadMedia = JSON.parse(fc.spreadMediaJson || "[]");
  } catch {
    platforms = [];
  }

  const claimReview = generateClaimReviewJsonLd({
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
    spreadSources: [
      ...spreadSocial.map((s) => s.name),
      ...spreadMedia.map((m) => m.name),
    ].filter(Boolean),
    locale,
  });

  const competingText =
    locale === "bn" ? fc.competingPerspectivesBn : fc.competingPerspectivesEn;

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {/* Valid Schema.org ClaimReview JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonForScriptTag(claimReview) }}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="no-print text-muted mb-5 text-xs">
        <Link href="/" className="hover:underline">{t(UI_STRINGS.nav.home, locale)}</Link>
        <span className="mx-2">/</span>
        <Link href="/fact-checks" className="hover:underline">{t(UI_STRINGS.nav.factChecks, locale)}</Link>
        <span className="mx-2">/</span>
        <span className="text-[var(--ink-primary)]">{getDistrictLabel(fc.district, locale)}</span>
      </nav>

      {/* Header */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <VerdictBadge verdict={fc.verdict} locale={locale} size="lg" />
          {fc.isDemoTemplate && (
            <span className="rounded border border-amber-600/40 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
              {t(UI_STRINGS.entry.demoTemplateBadge, locale)}
            </span>
          )}
        </div>

        <h1 className="font-display text-3xl font-bold leading-snug sm:text-4xl">
          {locale === "bn" ? fc.titleBn : fc.titleEn}
        </h1>

        <p className="text-muted text-base leading-relaxed sm:text-lg">
          {locale === "bn" ? fc.summaryBn : fc.summaryEn}
        </p>

        {/* Meta strip */}
        <dl className="surface-subtle grid gap-3 rounded-lg p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-muted flex items-center gap-1 font-semibold">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {t(UI_STRINGS.entry.firstPublished, locale)}
            </dt>
            <dd className="mt-0.5 font-medium">{formatBilingualDateTime(fc.firstPublishedAt, locale)}</dd>
          </div>
          <div>
            <dt className="text-muted font-semibold">{t(UI_STRINGS.entry.lastUpdated, locale)}</dt>
            <dd className="mt-0.5 font-medium">{formatBilingualDateTime(fc.lastUpdatedAt, locale)}</dd>
          </div>
          <div>
            <dt className="text-muted flex items-center gap-1 font-semibold">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {t(UI_STRINGS.entry.district, locale)}
            </dt>
            <dd className="mt-0.5 font-medium">
              {getDistrictLabel(fc.district, locale)} • {getMediaTypeLabel(fc.mediaType, locale)}
            </dd>
          </div>
          <div>
            <dt className="text-muted font-semibold">{t(UI_STRINGS.entry.claimDate, locale)}</dt>
            <dd className="mt-0.5 font-medium">
              {fc.claimDate ? formatBilingualDate(fc.claimDate, locale) : "—"}
            </dd>
          </div>
        </dl>

        {/* Platform tags & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {platforms.map((p) => (
              <span
                key={p}
                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-0.5 text-xs font-semibold"
              >
                {getPlatformLabel(p, locale)}
              </span>
            ))}
          </div>
          <div className="no-print flex flex-wrap gap-2">
            <a
              href={`/api/fact-checks/${fc.slug}/claim-review?lang=${locale}`}
              download
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--brand-primary)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {t(UI_STRINGS.entry.downloadJsonLd, locale)}
            </a>
            <PrintBriefButton />
          </div>
        </div>
      </header>

      {/* Cover Image */}
      {fc.coverImageUrl && (
        <figure className="mt-6 overflow-hidden rounded-xl border border-[var(--border-subtle)]">
          <img
            src={fc.coverImageUrl}
            alt={locale === "bn" ? fc.titleBn : fc.titleEn}
            className="aspect-video w-full object-cover"
          />
          <figcaption className="text-muted bg-[var(--bg-subtle)] px-4 py-2 text-xs">
            {fc.authorName} • {fc.isDemoTemplate ? "[DEMO TEMPLATE VISUAL]" : "Verified Editorial Media"}
          </figcaption>
        </figure>
      )}

      {/* Structured Rumor Scanner Editorial Sections */}
      <div className="mt-8 space-y-6">
        {/* 1. What is Being Claimed */}
        <section className="surface-card rounded-xl p-6">
          <h2 className="font-display mb-3 flex items-center gap-2 text-xl font-bold text-red-700 dark:text-red-400">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            {t(UI_STRINGS.entry.whatIsClaimed, locale)}
          </h2>
          <p className="whitespace-pre-line text-base leading-relaxed">
            {locale === "bn" ? fc.claimedTextBn : fc.claimedTextEn}
          </p>
        </section>

        {/* 2. Who is Spreading It */}
        <section className="surface-card rounded-xl p-6">
          <h2 className="font-display mb-4 flex items-center gap-2 text-xl font-bold">
            <Share2 className="brand-text h-5 w-5" aria-hidden="true" />
            {t(UI_STRINGS.entry.whoIsSpreading, locale)}
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="surface-subtle rounded-lg p-4">
              <h3 className="text-sm font-bold">{t(UI_STRINGS.entry.socialSpreaders, locale)}</h3>
              {spreadSocial.length === 0 ? (
                <p className="text-muted mt-2 text-xs">—</p>
              ) : (
                <ul className="mt-2 space-y-2 text-sm">
                  {spreadSocial.map((s, i) => (
                    <li key={i} className="space-y-0.5">
                      <div className="font-medium">{s.name}</div>
                      <div className="text-muted flex flex-wrap gap-3 text-xs">
                        {s.platform && <span>{getPlatformLabel(s.platform, locale)}</span>}
                        {s.url && (
                          <a href={safeHref(s.url)} target="_blank" rel="noopener noreferrer nofollow" className="brand-text inline-flex items-center gap-0.5 hover:underline">
                            Link <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {s.archiveUrl && (
                          <a href={safeHref(s.archiveUrl)} target="_blank" rel="noopener noreferrer" className="brand-text inline-flex items-center gap-0.5 hover:underline">
                            Archive <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="surface-subtle rounded-lg p-4">
              <h3 className="text-sm font-bold">{t(UI_STRINGS.entry.mediaSpreaders, locale)}</h3>
              {spreadMedia.length === 0 ? (
                <p className="text-muted mt-2 text-xs">—</p>
              ) : (
                <ul className="mt-2 space-y-2 text-sm">
                  {spreadMedia.map((m, i) => (
                    <li key={i} className="space-y-0.5">
                      <div className="font-medium">{m.name}</div>
                      <div className="text-muted flex flex-wrap gap-3 text-xs">
                        {m.url && (
                          <a href={safeHref(m.url)} target="_blank" rel="noopener noreferrer nofollow" className="brand-text inline-flex items-center gap-0.5 hover:underline">
                            Link <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {m.archiveUrl && (
                          <a href={safeHref(m.archiveUrl)} target="_blank" rel="noopener noreferrer" className="brand-text inline-flex items-center gap-0.5 hover:underline">
                            Archive <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* 3. The Fact / Evidence */}
        <section className="surface-card rounded-xl p-6">
          <h2 className="font-display mb-3 text-xl font-bold text-emerald-800 dark:text-emerald-400">
            {t(UI_STRINGS.entry.theFact, locale)}
          </h2>
          <div className="whitespace-pre-line text-base leading-relaxed">
            {locale === "bn" ? fc.factEvidenceBn : fc.factEvidenceEn}
          </div>
        </section>

        {/* 4. Competing Perspectives / Right of Reply */}
        {competingText && (
          <section className="surface-card rounded-xl p-6">
            <h2 className="font-display mb-3 flex items-center gap-2 text-xl font-bold">
              <Scale className="brand-text h-5 w-5" aria-hidden="true" />
              {t(UI_STRINGS.entry.competingPerspectives, locale)}
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed sm:text-base">
              {competingText}
            </p>
          </section>
        )}

        {/* 5. Archived Proof & Redacted Screenshots */}
        {evidence.length > 0 && (
          <section className="surface-card rounded-xl p-6">
            <h2 className="font-display mb-4 flex items-center gap-2 text-xl font-bold">
              <Archive className="brand-text h-5 w-5" aria-hidden="true" />
              {t(UI_STRINGS.entry.archivedProof, locale)}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {evidence.map((ev) => (
                <div key={ev.id} className="surface-subtle overflow-hidden rounded-lg">
                  {ev.filePath && (
                    <img
                      src={ev.filePath}
                      alt={locale === "bn" ? ev.labelBn : ev.labelEn}
                      className="aspect-video w-full object-cover"
                    />
                  )}
                  <div className="space-y-1.5 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{locale === "bn" ? ev.labelBn : ev.labelEn}</span>
                      {ev.isRedacted && (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {t(UI_STRINGS.entry.redactedBadge, locale)}
                        </span>
                      )}
                    </div>
                    <p className="text-muted">
                      {formatBilingualDateTime(ev.capturedAt, locale)}
                    </p>
                    <p className="break-all font-mono text-[10px]">
                      <strong>SHA-256:</strong> {ev.sha256}
                    </p>
                    {ev.phash && (
                      <p className="font-mono text-[10px]">
                        <strong>dHash:</strong> {ev.phash}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-3 pt-1">
                      {ev.originalUrl && (
                        <a href={safeHref(ev.originalUrl)} target="_blank" rel="noopener noreferrer nofollow" className="brand-text hover:underline">
                          Original URL
                        </a>
                      )}
                      {ev.archiveUrl && (
                        <a href={safeHref(ev.archiveUrl)} target="_blank" rel="noopener noreferrer" className="brand-text hover:underline">
                          Archive Snapshot
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 6. Correction Log */}
        <section className="surface-card rounded-xl p-6">
          <h2 className="font-display mb-3 flex items-center gap-2 text-lg font-bold">
            <History className="brand-text h-5 w-5" aria-hidden="true" />
            {t(UI_STRINGS.entry.correctionLog, locale)}
          </h2>
          {correctionLogs.length === 0 ? (
            <p className="text-muted text-sm">
              {locale === "bn"
                ? "এই প্রতিবেদনে কোনো সংশোধনী নথিভুক্ত হয়নি।"
                : "No post-publication corrections have been logged for this entry."}
            </p>
          ) : (
            <ol className="space-y-3 text-sm">
              {correctionLogs.map((c) => (
                <li key={c.id} className="surface-subtle rounded-lg p-3">
                  <div className="text-muted mb-1 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                    <span className="uppercase">{c.correctionType}</span>
                    <span>{formatBilingualDateTime(c.createdAt, locale)} • {c.editorName}</span>
                  </div>
                  <p>{locale === "bn" ? c.noteBn : c.noteEn}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </article>
  );
}
