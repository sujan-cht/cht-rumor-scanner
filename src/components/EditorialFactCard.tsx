"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, Eye, EyeOff, Share2 } from "lucide-react";
import { useEditorial } from "./EditorialProvider";
import { useLanguage } from "./LanguageProvider";
import { VerdictBadge } from "./VerdictBadge";
import { VERDICT_STYLE_MAP, formatRelativeTime } from "@/lib/editorial-data";
import type { EditorialFactCheck } from "@/lib/editorial-types";

export function EditorialFactCard({ item }: { item: EditorialFactCheck }) {
  const { locale } = useLanguage();
  const { dataSaver, isSaved, toggleSave, openShareStudio } = useEditorial();
  const [revealed, setRevealed] = useState(false);

  const saved = isSaved(item.id);
  const vStyle = VERDICT_STYLE_MAP[item.verdictGroup];
  const title = locale === "bn" ? item.titleBn : item.titleEn;
  const quickTruth = locale === "bn" ? item.quickTruthBn : item.quickTruthEn;
  const relTime = formatRelativeTime(item.publishedAt, locale);
  const shouldBlur = item.isSensitive && !revealed;

  return (
    <article className="app-card group flex flex-col overflow-hidden rounded-2xl transition hover:border-[#0F4C5C]/40 dark:hover:border-[#38BDF8]/40">
      {/* Desktop (>= sm): 16:9 top thumbnail matching Board 2 */}
      {!dataSaver && (
        <div className="relative hidden aspect-[16/9] w-full overflow-hidden bg-[var(--bg-subtle)] sm:block">
          <Link href={`/fact-checks/${item.slug}`} className="block h-full w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.coverImageUrl}
              alt={title}
              loading="lazy"
              className={`h-full w-full object-cover transition duration-300 ${
                shouldBlur
                  ? "scale-105 blur-md brightness-75"
                  : "group-hover:scale-[1.02]"
              }`}
            />
          </Link>
          {shouldBlur && (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              aria-label={
                locale === "bn"
                  ? "সংবেদনশীল ছবি দেখুন"
                  : "Reveal sensitive media"
              }
              className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-slate-950/45 px-4 text-center text-white backdrop-blur-[2px] transition hover:bg-slate-950/55"
            >
              <EyeOff className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-semibold leading-snug">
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
              className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-950"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locale === "bn" ? "লুকান" : "Hide"}</span>
            </button>
          )}
        </div>
      )}

      {/* Card Body */}
      <div className="flex flex-1 flex-col gap-3 p-3.5 sm:p-4">
        {/* Mobile (< sm): Compact horizontal layout matching Board 1 Screen 01 */}
        <div className="flex gap-3 sm:block">
          {!dataSaver && (
            <div className="relative h-[86px] w-[108px] shrink-0 overflow-hidden rounded-xl bg-[var(--bg-subtle)] sm:hidden">
              <Link href={`/fact-checks/${item.slug}`} className="block h-full w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.coverImageUrl}
                  alt={title}
                  loading="lazy"
                  className={`h-full w-full object-cover ${
                    shouldBlur ? "scale-105 blur-md brightness-75" : ""
                  }`}
                />
              </Link>
              {shouldBlur && (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  aria-label={
                    locale === "bn"
                      ? "সংবেদনশীল ছবি দেখুন"
                      : "Reveal sensitive media"
                  }
                  className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-slate-950/50 px-1 text-center text-white"
                >
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                  <span className="text-[10px] font-semibold leading-tight">
                    {locale === "bn" ? "ট্যাপ করুন" : "Tap"}
                  </span>
                </button>
              )}
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <VerdictBadge verdict={item.verdict} locale={locale} size="sm" />
              {dataSaver && (
                <span className="text-muted rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-semibold">
                  {locale === "bn" ? "ডেটা সেভার" : "Data-Saver"}
                </span>
              )}
            </div>
            <h2 className="text-[16px] font-semibold leading-[1.36] text-[var(--ink-primary)] sm:text-[18.5px] sm:leading-[1.38]">
              <Link
                href={`/fact-checks/${item.slug}`}
                className="line-clamp-3 transition hover:text-[#0F4C5C] dark:hover:text-[#38BDF8] sm:line-clamp-2"
              >
                {title}
              </Link>
            </h2>
          </div>
        </div>

        {/* Tinted Quick Truth Callout Strip */}
        <div
          className={`rounded-xl border px-3 py-2 text-[12.5px] leading-[1.45] sm:text-[13px] ${vStyle.stripClass}`}
        >
          <span className={`font-bold ${vStyle.stripLabelClass}`}>
            {locale === "bn" ? "আসল সত্য: " : "Quick Truth: "}
          </span>
          <span className="line-clamp-2">{quickTruth}</span>
        </div>

        {/* Footer: Source + Time left | Actions right */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
          <div className="text-muted flex min-w-0 items-center gap-1.5 text-[12px] sm:text-[12.5px]">
            <span className="truncate font-semibold text-[var(--ink-primary)]/85">
              {item.sourceOutlet}
            </span>
            <span aria-hidden="true">•</span>
            <span className="shrink-0 whitespace-nowrap">{relTime}</span>
          </div>

          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            <button
              type="button"
              onClick={() => toggleSave(item)}
              aria-label={
                saved
                  ? locale === "bn"
                    ? "সংরক্ষণ থেকে সরান"
                    : "Remove bookmark"
                  : locale === "bn"
                  ? "অফলাইনের জন্য সংরক্ষণ করুন"
                  : "Save offline"
              }
              title={
                saved
                  ? locale === "bn"
                    ? "সংরক্ষিত"
                    : "Saved"
                  : locale === "bn"
                  ? "সংরক্ষণ করুন"
                  : "Bookmark"
              }
              className={`inline-flex h-11 w-11 items-center justify-center rounded-xl transition sm:h-9 sm:w-9 ${
                saved
                  ? "brand-text bg-[#0F4C5C]/10 dark:bg-[#38BDF8]/15"
                  : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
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
              aria-label={
                locale === "bn" ? "শেয়ার কার্ড তৈরি করুন" : "Open Share Card Studio"
              }
              title={locale === "bn" ? "শেয়ার কার্ড" : "Share Card"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[#0F4C5C] dark:hover:text-[#38BDF8] sm:h-9 sm:w-9"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </button>

            <Link
              href={`/fact-checks/${item.slug}`}
              className="brand-text inline-flex h-11 items-center gap-1 whitespace-nowrap rounded-xl px-2 text-[12.5px] font-bold transition hover:bg-[var(--bg-subtle)] sm:h-9 sm:px-2.5 sm:text-[13px]"
            >
              <span className="hidden sm:inline">
                {locale === "bn" ? "বিস্তারিত পড়ুন" : "Read Details"}
              </span>
              <span className="sm:hidden">
                {locale === "bn" ? "পড়ুন" : "Read"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
