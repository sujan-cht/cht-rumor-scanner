"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  History,
  MapPin,
  Scale,
  Share2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { EditorialFactCard } from "./EditorialFactCard";
import { useEditorial } from "./EditorialProvider";
import { useLanguage } from "./LanguageProvider";
import { PrintBriefButton } from "./PrintBriefButton";
import { VerdictBadge } from "./VerdictBadge";
import { getDistrictLabel, getMediaTypeLabel, getPlatformLabel } from "@/lib/constants";
import { VERDICT_STYLE_MAP } from "@/lib/editorial-data";
import type { EditorialFactCheck } from "@/lib/editorial-types";
import { formatBilingualDate, formatBilingualDateTime } from "@/lib/i18n";
import { safeHref } from "@/lib/sanitize";

interface SpreaderEntry {
  name: string;
  platform?: string;
  url?: string;
  archiveUrl?: string;
}

interface EvidenceLite {
  id: string;
  labelBn: string;
  labelEn: string;
  filePath: string | null;
  sha256: string;
  phash: string | null;
  capturedAt: string;
  isRedacted: boolean;
}

interface CorrectionLite {
  id: string;
  correctionType: string;
  noteBn: string;
  noteEn: string;
  editorName: string;
  createdAt: string;
}

const FONT_SIZES = [16, 17.5, 19, 20.5] as const;

export function EditorialReaderClient({
  item,
  spreadSocial,
  spreadMedia,
  evidence,
  correctionLogs,
  related,
}: {
  item: EditorialFactCheck;
  spreadSocial: SpreaderEntry[];
  spreadMedia: SpreaderEntry[];
  evidence: EvidenceLite[];
  correctionLogs: CorrectionLite[];
  related: EditorialFactCheck[];
}) {
  const { locale } = useLanguage();
  const { isSaved, toggleSave, openShareStudio } = useEditorial();
  const [fontIdx, setFontIdx] = useState(1); // 17.5px default
  const [progress, setProgress] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [compareMode, setCompareMode] = useState<"side" | "claim" | "verified">("side");

  const saved = isSaved(item.id);
  const vStyle = VERDICT_STYLE_MAP[item.verdictGroup];
  const bodySizePx = FONT_SIZES[fontIdx];
  const shouldBlur = item.isSensitive && !revealed;

  useEffect(() => {
    const updateProgress = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(100);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => window.removeEventListener("scroll", updateProgress);
  }, []);

  const title = locale === "bn" ? item.titleBn : item.titleEn;
  const claimed = locale === "bn" ? item.claimedTextBn : item.claimedTextEn;
  const quickTruth = locale === "bn" ? item.quickTruthBn : item.quickTruthEn;
  const analysis = locale === "bn" ? item.factEvidenceBn : item.factEvidenceEn;
  const steps = locale === "bn" ? item.verificationStepsBn : item.verificationStepsEn;
  const geoNote = locale === "bn" ? item.geoVerificationBn : item.geoVerificationEn;
  const conclusion = locale === "bn" ? item.conclusionBn : item.conclusionEn;
  const competing =
    locale === "bn" ? item.competingPerspectivesBn : item.competingPerspectivesEn;

  return (
    <article className="pb-12">
      {/* Sticky Top Reader Bar with Reading Progress, A-/A+, Bookmark & Share Card */}
      <div className="no-print sticky top-[60px] z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur-md sm:top-16">
        <div className="mx-auto flex h-12 max-w-[920px] items-center justify-between gap-2 px-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-1.5 text-[13px] font-semibold text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{locale === "bn" ? "ফিরে যান" : "Back"}</span>
          </Link>

          <div className="flex items-center gap-1 sm:gap-1.5">
            {/* Font Size Adjuster */}
            <div
              className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)]"
              role="group"
              aria-label={locale === "bn" ? "লেখার আকার" : "Font size"}
            >
              <button
                type="button"
                onClick={() => setFontIdx((i) => Math.max(0, i - 1))}
                disabled={fontIdx === 0}
                aria-label={locale === "bn" ? "লেখা ছোট করুন" : "Decrease font size"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-l-lg text-xs font-bold text-[var(--ink-primary)] disabled:opacity-40 sm:h-8 sm:w-8"
              >
                A-
              </button>
              <span className="h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setFontIdx((i) => Math.min(FONT_SIZES.length - 1, i + 1))}
                disabled={fontIdx === FONT_SIZES.length - 1}
                aria-label={locale === "bn" ? "লেখা বড় করুন" : "Increase font size"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-r-lg text-xs font-bold text-[var(--ink-primary)] disabled:opacity-40 sm:h-8 sm:w-8"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={() => toggleSave(item)}
              aria-label={saved ? "Remove bookmark" : "Bookmark article"}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] transition sm:h-8 sm:w-8 ${
                saved
                  ? "brand-text border-[#0F4C5C]/40 bg-[#0F4C5C]/10 dark:border-[#38BDF8]/40 dark:bg-[#38BDF8]/15"
                  : "bg-[var(--bg-page)] text-[var(--ink-primary)] hover:border-[#0F4C5C]"
              }`}
            >
              <Bookmark
                className="h-4 w-4"
                fill={saved ? "currentColor" : "none"}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => openShareStudio(item)}
              className="brand-bg inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-bold sm:h-8"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {locale === "bn" ? "শেয়ার কার্ড" : "Share Card"}
              </span>
            </button>
          </div>
        </div>

        {/* Reading Progress Bar */}
        <div
          className="h-[2.5px] w-full bg-[var(--border-subtle)]"
          aria-hidden="true"
        >
          <div
            className="h-full bg-[#0F4C5C] transition-[width] duration-150 dark:bg-[#38BDF8]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Main Reader Container */}
      <div className="mx-auto max-w-[920px] px-4 pt-6 sm:px-6 sm:pt-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="no-print text-muted mb-3 text-xs font-medium">
          <Link href="/" className="hover:underline">
            {locale === "bn" ? "হোম" : "Home"}
          </Link>
          <span className="mx-1.5">/</span>
          <Link href="/fact-checks" className="hover:underline">
            {locale === "bn" ? "ফ্যাক্ট-চেকসমূহ" : "Fact-Checks"}
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-[var(--ink-primary)]">
            {getDistrictLabel(item.district, locale)}
          </span>
        </nav>

        {/* Headline & Meta */}
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <VerdictBadge verdict={item.verdict} locale={locale} size="md" />
            <span className="text-muted inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-0.5 text-[12px] font-medium">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {getDistrictLabel(item.district, locale)}
            </span>
            <span className="text-muted inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-0.5 text-[12px] font-medium">
              {getMediaTypeLabel(item.mediaType, locale)}
            </span>
          </div>

          <h1 className="text-2xl font-bold leading-[1.3] text-[var(--ink-primary)] sm:text-[32px] sm:leading-[1.28]">
            {title}
          </h1>

          <div className="text-muted flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {locale === "bn" ? "প্রকাশিত: " : "Published: "}
              {formatBilingualDateTime(item.publishedAt, locale)}
            </span>
            <span aria-hidden="true">•</span>
            <span>
              {locale === "bn" ? "যাচাইকারী সূত্র: " : "Verified by "}
              <strong className="text-[var(--ink-primary)]">{item.sourceOutlet}</strong>
            </span>
            {item.claimDate && (
              <>
                <span aria-hidden="true">•</span>
                <span>
                  {locale === "bn" ? "দাবির তারিখ: " : "Claim date: "}
                  {formatBilingualDate(item.claimDate, locale)}
                </span>
              </>
            )}
          </div>
        </header>

        {/* Top Executive Comparison Block (Board 2 Panel 02 & Board 1 Screen 02) */}
        <section
          aria-label={locale === "bn" ? "দাবি বনাম আসল সত্য" : "Viral claim vs verified fact"}
          className="mt-6 grid gap-3.5 md:grid-cols-2"
        >
          <div className="rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 sm:p-5 dark:border-red-900/70 dark:bg-red-950/35">
            <h2 className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-[#B91C1C] dark:text-red-300">
              <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {locale === "bn" ? "ভাইরাল দাবি (VIRAL CLAIM)" : "VIRAL CLAIM"}
              </span>
            </h2>
            <p className="mt-2 max-w-[68ch] text-[15px] leading-[1.6] text-[#7F1D1D] dark:text-red-100">
              {claimed}
            </p>
          </div>

          <div className="rounded-2xl border border-[#6EE7B7] bg-[#ECFDF5] p-4 sm:p-5 dark:border-emerald-900/70 dark:bg-emerald-950/35">
            <h2 className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-[#047857] dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {locale === "bn" ? "আসল সত্য (VERIFIED FACT)" : "VERIFIED FACT"}
              </span>
            </h2>
            <p className="mt-2 max-w-[68ch] text-[15px] font-semibold leading-[1.6] text-[#064E3B] dark:text-emerald-100">
              {quickTruth}
            </p>
          </div>
        </section>

        {/* Sensitive / Lead Visual (Board 1 Screen 02) */}
        <figure className="relative mt-5 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.coverImageUrl}
            alt={title}
            className={`aspect-video w-full object-cover transition duration-300 ${
              shouldBlur ? "scale-105 blur-lg brightness-75" : ""
            }`}
          />
          {shouldBlur && (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/45 px-4 text-center text-white backdrop-blur-[2px]"
            >
              <EyeOff className="h-7 w-7" aria-hidden="true" />
              <span className="text-sm font-bold">
                {locale === "bn"
                  ? "সংবেদনশীল ছবি — দেখতে ট্যাপ করুন"
                  : "Sensitive Media — Tap to View"}
              </span>
            </button>
          )}
          {item.isSensitive && revealed && (
            <button
              type="button"
              onClick={() => setRevealed(false)}
              className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg bg-slate-950/80 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locale === "bn" ? "পুনরায় ব্লার করুন" : "Blur Again"}</span>
            </button>
          )}
          <figcaption className="text-muted flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-card)] px-4 py-2 text-xs">
            <span>
              {item.authorName} • {item.sourceOutlet}
            </span>
            <span className="font-mono text-[11px]">
              {item.platforms.map((p) => getPlatformLabel(p, locale)).join(" • ")}
            </span>
          </figcaption>
        </figure>

        {/* Body Investigation Sections with Adjustable Font Size */}
        <div
          className="mt-7 space-y-6"
          style={{ fontSize: `${bodySizePx}px`, lineHeight: 1.75 }}
        >
          {/* Claim Analysis */}
          <section className="app-card rounded-2xl p-5 sm:p-6">
            <h2 className="text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
              {locale === "bn" ? "দাবির বিশ্লেষণ" : "Claim Analysis"}
            </h2>
            <p className="mt-3 max-w-[68ch] whitespace-pre-line text-[var(--ink-primary)]/90">
              {analysis}
            </p>
          </section>

          {/* Key Evidence & Verification Steps */}
          <section className="app-card rounded-2xl p-5 sm:p-6">
            <h2 className="text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
              {locale === "bn"
                ? "প্রমাণ ও যাচাইকরণ ধাপ"
                : "Key Evidence & Verification Steps"}
            </h2>
            <ul className="mt-3 space-y-2.5">
              {steps.map((step, i) => (
                <li
                  key={i}
                  className="flex max-w-[68ch] items-start gap-2.5 text-[var(--ink-primary)]/90"
                >
                  <ShieldCheck
                    className="brand-text mt-1.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4 text-sm">
              <a
                href={safeHref(item.sourceUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#0F4C5C] bg-[var(--bg-card)] px-4 font-bold text-[#0F4C5C] transition hover:bg-[#0F4C5C] hover:text-white dark:border-[#38BDF8] dark:text-[#38BDF8] dark:hover:bg-[#38BDF8] dark:hover:text-[#0B1120]"
              >
                <span>
                  {locale === "bn" ? "মূল প্রতিবেদন পড়ুন" : "Original Source"}
                </span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => openShareStudio(item)}
                className="brand-bg inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 font-bold"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                <span>
                  {locale === "bn"
                    ? "কাউন্টার-গুজব শেয়ার কার্ড"
                    : "Create Counter-Rumor Card"}
                </span>
              </button>
            </div>
          </section>

          {/* Geographic & Timestamp Verification */}
          <section className="app-card rounded-2xl p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
              <MapPin className="brand-text h-5 w-5" aria-hidden="true" />
              <span>
                {locale === "bn"
                  ? "ভৌগোলিক ও সময় যাচাই"
                  : "Geographic & Timestamp Verification"}
              </span>
            </h2>
            <p className="mt-2.5 max-w-[68ch] text-[var(--ink-primary)]/90">
              {geoNote}
            </p>
          </section>

          {/* Original vs. Debunked Visual Comparison Card (Board 2 Panel 02) */}
          <section className="app-card rounded-2xl p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
                {locale === "bn"
                  ? "তুলনামূলক দৃশ্যমান প্রমাণ"
                  : "Original vs. Debunked Comparison"}
              </h2>
              <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setCompareMode("side")}
                  className={`rounded-md px-2.5 py-1 transition ${
                    compareMode === "side"
                      ? "bg-[#0F4C5C] text-white dark:bg-[#38BDF8] dark:text-[#0B1120]"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  {locale === "bn" ? "পাশাপাশি" : "Side-by-side"}
                </button>
                <button
                  type="button"
                  onClick={() => setCompareMode("claim")}
                  className={`rounded-md px-2.5 py-1 transition ${
                    compareMode === "claim"
                      ? "bg-[#0F4C5C] text-white dark:bg-[#38BDF8] dark:text-[#0B1120]"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  {locale === "bn" ? "দাবি" : "Claim"}
                </button>
                <button
                  type="button"
                  onClick={() => setCompareMode("verified")}
                  className={`rounded-md px-2.5 py-1 transition ${
                    compareMode === "verified"
                      ? "bg-[#0F4C5C] text-white dark:bg-[#38BDF8] dark:text-[#0B1120]"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  {locale === "bn" ? "প্রমাণ" : "Proof"}
                </button>
              </div>
            </div>

            <div
              className={`grid gap-4 ${
                compareMode === "side" ? "sm:grid-cols-2" : "grid-cols-1"
              }`}
            >
              {(compareMode === "side" || compareMode === "claim") && (
                <div className="overflow-hidden rounded-xl border border-[#FCA5A5] bg-[#FEF2F2]/60 dark:border-red-900/60 dark:bg-red-950/20">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.coverImageUrl}
                      alt={locale === "bn" ? item.originalVisualCaptionBn : item.originalVisualCaptionEn}
                      className={`h-full w-full object-cover ${
                        shouldBlur ? "scale-105 blur-md brightness-75" : "opacity-90"
                      }`}
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-md bg-slate-950/80 px-2 py-0.5 text-[11px] font-bold uppercase text-white">
                      {locale === "bn" ? "প্রচারিত দাবি" : "Circulating Post"}
                    </span>
                  </div>
                  <div className="p-3 text-[13px] leading-snug text-[#7F1D1D] dark:text-red-200">
                    <strong className="block font-bold">
                      {locale === "bn"
                        ? item.originalVisualCaptionBn
                        : item.originalVisualCaptionEn}
                    </strong>
                    <span className="mt-0.5 line-clamp-2 block">{claimed}</span>
                  </div>
                </div>
              )}

              {(compareMode === "side" || compareMode === "verified") && (
                <div className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#FAF9F6] dark:bg-[#0f172a]">
                  <div className="flex aspect-[16/10] flex-col items-center justify-center p-4 text-center">
                    <div
                      className="inline-block -rotate-6 rounded-lg border-[3px] px-4 py-1.5 text-lg font-extrabold tracking-widest uppercase"
                      style={{
                        borderColor: vStyle.hexText,
                        color: vStyle.hexText,
                        backgroundColor: vStyle.hexBg,
                      }}
                    >
                      {locale === "bn" ? vStyle.stampBn : vStyle.shortEn}
                    </div>
                    <p className="mt-3 max-w-xs text-[13px] font-semibold leading-snug text-slate-800 dark:text-slate-100">
                      {quickTruth}
                    </p>
                  </div>
                  <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-[13px] leading-snug text-[var(--ink-primary)]">
                    <strong className="block font-bold">
                      {locale === "bn"
                        ? item.debunkedVisualCaptionBn
                        : item.debunkedVisualCaptionEn}
                    </strong>
                    <span className="text-muted mt-0.5 block text-xs">
                      {geoNote}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Conclusion */}
          <section
            className={`rounded-2xl border p-5 sm:p-6 ${vStyle.stripClass}`}
          >
            <h2 className="flex flex-wrap items-center gap-2 text-lg font-bold sm:text-xl">
              <span>{locale === "bn" ? "উপসংহার:" : "Conclusion:"}</span>
              <VerdictBadge verdict={item.verdict} locale={locale} size="md" />
            </h2>
            <p className="mt-2 max-w-[68ch] font-medium">{conclusion}</p>
          </section>

          {competing && (
            <section className="app-card rounded-2xl p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--ink-primary)]">
                <Scale className="brand-text h-5 w-5" aria-hidden="true" />
                <span>
                  {locale === "bn" ? "উভয় পক্ষের বক্তব্য" : "Competing Perspectives"}
                </span>
              </h2>
              <p className="mt-2 max-w-[68ch] whitespace-pre-line text-sm leading-relaxed sm:text-base">
                {competing}
              </p>
            </section>
          )}
        </div>

        {/* Spreaders, Evidence SHA-256 & Export Utilities */}
        <div className="mt-8 space-y-5 text-sm">
          {(spreadSocial.length > 0 || spreadMedia.length > 0) && (
            <section className="app-card rounded-2xl p-5">
              <h2 className="mb-3 text-base font-bold text-[var(--ink-primary)]">
                {locale === "bn" ? "প্রচারের উৎস" : "Identified Spreaders"}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {spreadSocial.length > 0 && (
                  <div className="surface-subtle rounded-xl p-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide">
                      {locale === "bn" ? "সোশ্যাল মিডিয়া" : "Social Media"}
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs">
                      {spreadSocial.map((s, i) => (
                        <li key={i} className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{s.name}</span>
                          {s.url && (
                            <a
                              href={safeHref(s.url)}
                              target="_blank"
                              rel="noopener noreferrer nofollow"
                              className="brand-text hover:underline"
                            >
                              Link ↗
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {spreadMedia.length > 0 && (
                  <div className="surface-subtle rounded-xl p-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide">
                      {locale === "bn" ? "সংবাদ / ওয়েব" : "Media / Web"}
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs">
                      {spreadMedia.map((m, i) => (
                        <li key={i} className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{m.name}</span>
                          {m.url && (
                            <a
                              href={safeHref(m.url)}
                              target="_blank"
                              rel="noopener noreferrer nofollow"
                              className="brand-text hover:underline"
                            >
                              Link ↗
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}

          {evidence.length > 0 && (
            <section className="app-card rounded-2xl p-5">
              <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[var(--ink-primary)]">
                <Archive className="brand-text h-4 w-4" aria-hidden="true" />
                <span>
                  {locale === "bn"
                    ? "আর্কাইভকৃত প্রমাণ ও ফরেনসিক হ্যাশ"
                    : "Archived Evidence & Forensic Hashes"}
                </span>
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {evidence.map((ev) => (
                  <div key={ev.id} className="surface-subtle overflow-hidden rounded-xl p-3 text-xs">
                    <div className="font-bold">
                      {locale === "bn" ? ev.labelBn : ev.labelEn}
                    </div>
                    <p className="text-muted mt-0.5">
                      {formatBilingualDateTime(ev.capturedAt, locale)}
                    </p>
                    <p className="mt-1 break-all font-mono text-[10px]">
                      <strong>SHA-256:</strong> {ev.sha256}
                    </p>
                    {ev.phash && (
                      <p className="font-mono text-[10px]">
                        <strong>dHash:</strong> {ev.phash}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="app-card rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--ink-primary)]">
                <History className="brand-text h-4 w-4" aria-hidden="true" />
                <span>{locale === "bn" ? "সংশোধনী লগ" : "Correction Log"}</span>
              </h2>
              <div className="no-print flex flex-wrap gap-2">
                <a
                  href={`/api/fact-checks/${item.slug}/claim-review?lang=${locale}`}
                  download
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-xs font-semibold hover:border-[#0F4C5C]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ClaimReview JSON-LD</span>
                </a>
                <PrintBriefButton />
              </div>
            </div>
            {correctionLogs.length === 0 ? (
              <p className="text-muted mt-2 text-xs">
                {locale === "bn"
                  ? "এই প্রতিবেদনে কোনো সংশোধনী নথিভুক্ত হয়নি।"
                  : "No post-publication corrections have been logged for this entry."}
              </p>
            ) : (
              <ol className="mt-3 space-y-2 text-xs">
                {correctionLogs.map((c) => (
                  <li key={c.id} className="surface-subtle rounded-lg p-3">
                    <div className="text-muted mb-1 flex flex-wrap justify-between gap-2 font-semibold">
                      <span className="uppercase">{c.correctionType}</span>
                      <span>
                        {formatBilingualDateTime(c.createdAt, locale)} • {c.editorName}
                      </span>
                    </div>
                    <p>{locale === "bn" ? c.noteBn : c.noteEn}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* Related Fact-Checks */}
        {related.length > 0 && (
          <section className="no-print mt-10 border-t border-[var(--border-subtle)] pt-8">
            <h2 className="mb-4 text-lg font-bold text-[var(--ink-primary)]">
              {locale === "bn"
                ? "সম্পর্কিত সিএইচটি ফ্যাক্ট-চেক"
                : "Related CHT Fact-Checks"}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {related.map((rel) => (
                <EditorialFactCard key={rel.id} item={rel} />
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
