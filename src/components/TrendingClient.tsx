"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Flame, Share2 } from "lucide-react";
import { useEditorial } from "./EditorialProvider";
import { useLanguage } from "./LanguageProvider";
import { VerdictBadge } from "./VerdictBadge";
import { getDistrictLabel } from "@/lib/constants";
import { VERDICT_STYLE_MAP, formatRelativeTime } from "@/lib/editorial-data";
import type { EditorialFactCheck } from "@/lib/editorial-types";

export function TrendingClient({ items }: { items: EditorialFactCheck[] }) {
  const { locale } = useLanguage();
  const { openShareStudio } = useEditorial();
  const [districtFilter, setDistrictFilter] = useState("all");

  const sorted = useMemo(() => {
    const base =
      districtFilter === "all"
        ? items
        : items.filter(
            (x) =>
              x.district === districtFilter ||
              x.areaTags.includes(districtFilter as EditorialFactCheck["areaTags"][number])
          );
    return [...base].sort((a, b) => {
      const scoreA = (a.isFeatured ? 6 : 0) + (a.isTrending ? 3 : 0);
      const scoreB = (b.isFeatured ? 6 : 0) + (b.isTrending ? 3 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });
  }, [items, districtFilter]);

  const toBnNum = (n: number) => {
    const padded = String(n).padStart(2, "0");
    return locale === "bn"
      ? padded.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)])
      : padded;
  };

  return (
    <div className="mx-auto max-w-[920px] px-3.5 py-6 sm:px-6 sm:py-8">
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[var(--ink-primary)] sm:text-[28px]">
            <Flame className="h-6 w-6 text-[#B91C1C] dark:text-red-400" aria-hidden="true" />
            <span>
              {locale === "bn" ? "ট্রেন্ডিং গুজব অ্যালার্ট" : "Trending Alerts"}
            </span>
          </h1>
          <p className="text-muted mt-1 text-[13.5px] sm:text-sm">
            {locale === "bn"
              ? "পার্বত্য চট্টগ্রামে দ্রুত ছড়াতে থাকা যাচাইকৃত গুজব ও তাৎক্ষণিক শেয়ারযোগ্য ফ্যাক্ট কার্ড।"
              : "Fast-spreading rumors across the Chittagong Hill Tracts with one-tap counter-rumor cards."}
          </p>
        </div>

        <div className="scrollbar-none flex gap-1.5 overflow-x-auto pb-0.5">
          {[
            { key: "all", bn: "সব", en: "All" },
            { key: "rangamati", bn: "রাঙামাটি", en: "Rangamati" },
            { key: "khagrachhari", bn: "খাগড়াছড়ি", en: "Khagrachhari" },
            { key: "bandarban", bn: "বান্দরবান", en: "Bandarban" },
          ].map((d) => {
            const active = districtFilter === d.key;
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => setDistrictFilter(d.key)}
                className={`inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold transition ${
                  active
                    ? "border-[#0F4C5C] bg-[#0F4C5C] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0B1120]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)]"
                }`}
              >
                {locale === "bn" ? d.bn : d.en}
              </button>
            );
          })}
        </div>
      </header>

      <ol className="space-y-3.5">
        {sorted.map((item, idx) => {
          const vStyle = VERDICT_STYLE_MAP[item.verdictGroup];
          const isUrgent = idx < 2;
          return (
            <li
              key={item.id}
              className="app-card rounded-2xl p-4 transition hover:border-[#0F4C5C]/40 dark:hover:border-[#38BDF8]/40 sm:p-5"
            >
              <div className="flex items-start gap-3.5">
                <span
                  className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-base font-extrabold ${
                    isUrgent
                      ? "bg-[#FEF2F2] text-[#B91C1C] dark:bg-red-950/50 dark:text-red-300"
                      : "bg-[#FFFBEB] text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300"
                  }`}
                >
                  {toBnNum(idx + 1)}
                </span>

                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isUrgent
                            ? "bg-[#B91C1C] text-white"
                            : "bg-[#B45309] text-white"
                        }`}
                      >
                        <Flame className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {locale === "bn"
                            ? item.velocityLabelBn
                            : item.velocityLabelEn}
                        </span>
                      </span>
                      <VerdictBadge verdict={item.verdict} locale={locale} size="xs" />
                    </div>
                    <span className="text-muted text-xs font-semibold">
                      {getDistrictLabel(item.district, locale)} •{" "}
                      {formatRelativeTime(item.publishedAt, locale)}
                    </span>
                  </div>

                  <h2 className="text-[17px] font-bold leading-[1.36] text-[var(--ink-primary)] sm:text-[19px]">
                    <Link
                      href={`/fact-checks/${item.slug}`}
                      className="transition hover:text-[#0F4C5C] dark:hover:text-[#38BDF8]"
                    >
                      {locale === "bn" ? item.titleBn : item.titleEn}
                    </Link>
                  </h2>

                  <div
                    className={`rounded-xl border px-3 py-2 text-[13px] leading-snug ${vStyle.stripClass}`}
                  >
                    <span className={`font-bold ${vStyle.stripLabelClass}`}>
                      {locale === "bn" ? "আসল সত্য: " : "Quick Truth: "}
                    </span>
                    <span className="line-clamp-2">
                      {locale === "bn" ? item.quickTruthBn : item.quickTruthEn}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => openShareStudio(item)}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 text-[13.5px] font-bold text-[var(--ink-primary)] transition hover:border-[#0F4C5C] hover:text-[#0F4C5C] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
                    >
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {locale === "bn"
                          ? "শেয়ার ফ্যাক্ট কার্ড"
                          : "Share Fact Card"}
                      </span>
                    </button>
                    <Link
                      href={`/fact-checks/${item.slug}`}
                      className="brand-bg inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-5 text-[13.5px] font-bold"
                    >
                      <span>
                        {locale === "bn" ? "বিস্তারিত পড়ুন" : "Read Verification"}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
