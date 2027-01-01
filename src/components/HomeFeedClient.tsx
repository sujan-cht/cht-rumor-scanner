"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Flame,
  MapPin,
  Search,
  Send,
  WifiOff,
  X,
} from "lucide-react";
import { EditorialFactCard } from "./EditorialFactCard";
import { useEditorial } from "./EditorialProvider";
import { useLanguage } from "./LanguageProvider";
import {
  AREA_TAGS,
  PARTNER_SOURCES,
  VERDICT_FILTER_CHIPS,
} from "@/lib/editorial-data";
import type { EditorialFactCheck } from "@/lib/editorial-types";
import {
  filterEditorialFactChecks,
  type EditorialFilters,
} from "@/services/factCheckService";

export function HomeFeedClient({
  items,
  initialFilters,
  focusSearch = false,
}: {
  items: EditorialFactCheck[];
  initialFilters: EditorialFilters;
  focusSearch?: boolean;
}) {
  const { locale } = useLanguage();
  const { dataSaver, toggleDataSaver } = useEditorial();
  const router = useRouter();

  const [query, setQuery] = useState(initialFilters.q || "");
  const [area, setArea] = useState(initialFilters.area || "all");
  const [verdict, setVerdict] = useState(initialFilters.verdict || "all");
  const [source, setSource] = useState(initialFilters.source || "all");
  const [quickClaim, setQuickClaim] = useState("");

  useEffect(() => {
    if (focusSearch) {
      const el = document.getElementById("editorial-search-input");
      el?.focus();
    }
  }, [focusSearch]);

  const filtered = useMemo(
    () =>
      filterEditorialFactChecks(items, {
        q: query,
        area,
        verdict,
        source,
      }),
    [items, query, area, verdict, source]
  );

  const trendingList = useMemo(() => {
    const prioritized = [...items].sort((a, b) => {
      const scoreA = (a.isFeatured ? 4 : 0) + (a.isTrending ? 2 : 0);
      const scoreB = (b.isFeatured ? 4 : 0) + (b.isTrending ? 2 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });
    return prioritized.slice(0, 5);
  }, [items]);

  const hasActiveFilter =
    query.trim() !== "" || area !== "all" || verdict !== "all" || source !== "all";

  const clearFilters = () => {
    setQuery("");
    setArea("all");
    setVerdict("all");
    setSource("all");
  };

  const handleQuickSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickClaim.trim();
    if (!trimmed) {
      router.push("/submit");
      return;
    }
    if (/^https?:\/\//i.test(trimmed)) {
      router.push(`/submit?url=${encodeURIComponent(trimmed)}`);
    } else {
      router.push(`/submit?text=${encodeURIComponent(trimmed)}`);
    }
  };

  const toBnNum = (n: number) =>
    locale === "bn"
      ? String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)])
      : String(n);

  return (
    <div className="mx-auto max-w-[1360px] pb-8 lg:px-6 lg:pt-5">
      {/* MOBILE Sticky Search Bar + Scrollable Chips (Board 1 Screen 01) */}
      <div className="sticky top-[60px] z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/95 px-3.5 pt-2.5 pb-2 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="text-muted pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="editorial-search-input-mobile"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                locale === "bn"
                  ? "গুজব, জেলা বা ফেসবুক লিংক সার্চ করুন..."
                  : "Search verified facts, rumors, or districts..."
              }
              className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] pr-9 pl-9 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/80"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={locale === "bn" ? "সার্চ মুছুন" : "Clear search"}
                className="text-muted absolute top-1/2 right-1 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={toggleDataSaver}
            aria-pressed={dataSaver}
            title={locale === "bn" ? "ডেটা সেভার মোড" : "Data-Saver Mode"}
            aria-label={
              locale === "bn"
                ? dataSaver
                  ? "ডেটা সেভার চালু আছে"
                  : "ডেটা সেভার চালু করুন"
                : dataSaver
                ? "Disable Data-Saver mode"
                : "Enable Data-Saver mode"
            }
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
              dataSaver
                ? "border-[#0F4C5C] bg-[#0F4C5C] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0B1120]"
                : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-secondary)]"
            }`}
          >
            <WifiOff className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Verdict Chips Row */}
        <div className="scrollbar-none mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
          {VERDICT_FILTER_CHIPS.map((chip) => {
            const active = verdict === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setVerdict(chip.key)}
                className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[12.5px] font-semibold transition ${
                  active
                    ? "border-[#0F4C5C] bg-[#0F4C5C] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0B1120]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)]"
                }`}
              >
                {chip.dotColor && !active && (
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: chip.dotColor }}
                    aria-hidden="true"
                  />
                )}
                <span>{locale === "bn" ? chip.labelBn : chip.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* District / Area Chips Row */}
        <div className="scrollbar-none mt-1.5 flex gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setArea("all")}
            className={`inline-flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 text-[12px] font-semibold transition ${
              area === "all"
                ? "border-[#0F4C5C]/40 bg-[#0F4C5C]/10 text-[#0F4C5C] dark:border-[#38BDF8]/50 dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]"
                : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-secondary)]"
            }`}
          >
            {locale === "bn" ? "সব এলাকা" : "All Areas"}
          </button>
          {AREA_TAGS.map((tag) => {
            const active = area === tag.key;
            return (
              <button
                key={tag.key}
                type="button"
                onClick={() => setArea(active ? "all" : tag.key)}
                className={`inline-flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 text-[12px] font-semibold transition ${
                  active
                    ? "border-[#0F4C5C]/40 bg-[#0F4C5C]/10 text-[#0F4C5C] dark:border-[#38BDF8]/50 dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-secondary)]"
                }`}
              >
                {locale === "bn" ? tag.labelBn : tag.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* DESKTOP Compact Single-Row Search & Filter Toolbar (Board 2 Panel 01) */}
      <section
        aria-label={locale === "bn" ? "সার্চ ও ফিল্টার" : "Search and filters"}
        className="mb-5 hidden flex-wrap items-center gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 lg:flex"
      >
        <div className="relative min-w-[260px] flex-1">
          <Search
            className="text-muted pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="editorial-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              locale === "bn"
                ? "দাবি, গুজব, জেলা বা কীওয়ার্ড সার্চ করুন... (/)"
                : "Search claims, rumors, or keywords... (/)"
            }
            className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] pr-8 pl-9 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/80"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={locale === "bn" ? "সার্চ মুছুন" : "Clear search"}
              className="text-muted absolute top-1/2 right-2 -translate-y-1/2 hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <label className="sr-only" htmlFor="filter-area-select">
          {locale === "bn" ? "জেলা ও এলাকা" : "District and Area"}
        </label>
        <select
          id="filter-area-select"
          value={area}
          onChange={(e) => setArea(e.target.value)}
          className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm font-medium text-[var(--ink-primary)]"
        >
          <option value="all">
            {locale === "bn" ? "জেলা: সব (৩ পার্বত্য জেলা)" : "District: All CHT"}
          </option>
          {AREA_TAGS.map((tag) => (
            <option key={tag.key} value={tag.key}>
              {locale === "bn" ? tag.labelBn : tag.labelEn}
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="filter-verdict-select">
          {locale === "bn" ? "ভার্ডিক্ট" : "Verdict"}
        </label>
        <select
          id="filter-verdict-select"
          value={verdict}
          onChange={(e) => setVerdict(e.target.value)}
          className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm font-medium text-[var(--ink-primary)]"
        >
          {VERDICT_FILTER_CHIPS.map((v) => (
            <option key={v.key} value={v.key}>
              {v.key === "all"
                ? locale === "bn"
                  ? "ভার্ডিক্ট: সব"
                  : "Verdict: All"
                : locale === "bn"
                ? v.labelBn
                : v.labelEn}
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="filter-source-select">
          {locale === "bn" ? "সোর্স" : "Source"}
        </label>
        <select
          id="filter-source-select"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm font-medium text-[var(--ink-primary)]"
        >
          <option value="all">
            {locale === "bn" ? "সোর্স: সব প্ল্যাটফর্ম" : "Source: All Platforms"}
          </option>
          {PARTNER_SOURCES.map((src) => (
            <option key={src.id} value={src.name.toLowerCase()}>
              {locale === "bn" ? src.nameBn : src.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={toggleDataSaver}
          aria-pressed={dataSaver}
          className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition ${
            dataSaver
              ? "border-[#0F4C5C] bg-[#0F4C5C] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0B1120]"
              : "border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{locale === "bn" ? "ডেটা সেভার" : "Data-Saver"}</span>
        </button>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={clearFilters}
            className="h-10 whitespace-nowrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[#B91C1C] hover:text-[#B91C1C]"
          >
            {locale === "bn" ? "ফিল্টার মুছুন" : "Clear Filters"}
          </button>
        )}
      </section>

      {/* Main 2-Column Editorial Workspace (~68% feed / ~32% sticky sidebar) */}
      <div className="grid gap-6 px-3.5 pt-4 lg:grid-cols-12 lg:px-0 lg:pt-0">
        {/* Left Feed Column */}
        <section className="lg:col-span-8" aria-label={locale === "bn" ? "ফ্যাক্ট-চেক ফিড" : "Fact-check feed"}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-[15px] font-bold text-[var(--ink-primary)] sm:text-base">
              {locale === "bn"
                ? `যাচাইকৃত ফ্যাক্ট-চেক (${toBnNum(filtered.length)})`
                : `Verified Fact-Checks (${filtered.length})`}
            </h1>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="brand-text text-xs font-bold hover:underline lg:hidden"
              >
                {locale === "bn" ? "ফিল্টার মুছুন" : "Clear Filters"}
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="surface-card rounded-2xl border-dashed px-6 py-12 text-center">
              <p className="text-base font-bold text-[var(--ink-primary)]">
                {locale === "bn"
                  ? "এই বিষয়ে কোনো প্রকাশিত ফ্যাক্ট-চেক পাওয়া যায়নি।"
                  : "No matching published fact-check found."}
              </p>
              <p className="text-muted mx-auto mt-1.5 max-w-md text-sm">
                {locale === "bn"
                  ? "গুজবটি নতুন হলে এখনই আমাদের টিপ-লাইনে জমা দিন — সম্পাদকীয় ডেস্ক দ্রুত যাচাই করবে।"
                  : "If this rumor is newly circulating, submit it now for rapid verification."}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <Link
                  href={`/submit${query.trim() ? `?text=${encodeURIComponent(query.trim())}` : ""}`}
                  className="brand-bg inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {locale === "bn"
                      ? "এই বিষয়ে ফ্যাক্ট-চেক নেই — এখনই যাচাইয়ে জমা দিন"
                      : "No fact-check yet — Submit for verification"}
                  </span>
                </Link>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 text-sm font-semibold"
                  >
                    {locale === "bn" ? "সব দেখুন" : "Show All"}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {filtered.map((item) => (
                <EditorialFactCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>

        {/* Right Sticky Sidebar (~32%, Board 2 Panel 01) */}
        <aside className="space-y-4 lg:sticky lg:top-[84px] lg:col-span-4 lg:self-start">
          {/* 1. Weekly Trending Rumors */}
          <div className="app-card rounded-2xl p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-[13.5px] font-bold uppercase tracking-wide text-[var(--ink-primary)]">
                <Flame className="h-4 w-4 text-[#B91C1C] dark:text-red-400" aria-hidden="true" />
                <span>
                  {locale === "bn"
                    ? "সাপ্তাহিক ট্রেন্ডিং গুজব"
                    : "Weekly Trending Rumors"}
                </span>
              </h2>
              <Link
                href="/trending"
                className="brand-text text-xs font-bold hover:underline"
              >
                {locale === "bn" ? "সব" : "All"}
              </Link>
            </div>
            <ol className="divide-y divide-[var(--border-subtle)]">
              {trendingList.map((item, idx) => (
                <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                  <Link
                    href={`/fact-checks/${item.slug}`}
                    className="group flex items-start gap-2.5"
                  >
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--bg-subtle)] text-[11px] font-bold text-[var(--ink-primary)]">
                      {toBnNum(idx + 1)}
                    </span>
                    <span className="line-clamp-2 text-[13.5px] font-medium leading-[1.4] text-[var(--ink-primary)] transition group-hover:text-[#0F4C5C] dark:group-hover:text-[#38BDF8]">
                      {locale === "bn" ? item.titleBn : item.titleEn}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>

          {/* 2. Districts & Key Areas */}
          <div className="app-card rounded-2xl p-4 sm:p-5">
            <h2 className="mb-3 flex items-center gap-1.5 text-[13.5px] font-bold uppercase tracking-wide text-[var(--ink-primary)]">
              <MapPin className="brand-text h-4 w-4" aria-hidden="true" />
              <span>
                {locale === "bn"
                  ? "জেলা ও এলাকা ট্যাগ"
                  : "Districts & Key Areas"}
              </span>
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {AREA_TAGS.map((tag) => {
                const active = area === tag.key;
                return (
                  <button
                    key={tag.key}
                    type="button"
                    onClick={() => setArea(active ? "all" : tag.key)}
                    className={`inline-flex min-h-[34px] items-center rounded-full border px-3 text-[12.5px] font-semibold transition ${
                      active
                        ? "border-[#0F4C5C] bg-[#0F4C5C] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0B1120]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--ink-primary)] hover:border-[#0F4C5C] dark:hover:border-[#38BDF8]"
                    }`}
                  >
                    {locale === "bn" ? tag.labelBn : tag.labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Quick Rumor Submit Box */}
          <div className="app-card rounded-2xl p-4 sm:p-5">
            <h2 className="text-[13.5px] font-bold uppercase tracking-wide text-[var(--ink-primary)]">
              {locale === "bn" ? "কুইক গুজব সাবমিট" : "Submit a Rumor"}
            </h2>
            <p className="text-muted mt-1 text-[13px] leading-snug">
              {locale === "bn"
                ? "সোশ্যাল মিডিয়ায় সন্দেহজনক পোস্ট বা গুজব দেখেছেন? লিংক বা দাবি পাঠান।"
                : "Seen suspicious claims on social media? Paste a link or claim below."}
            </p>
            <form onSubmit={handleQuickSubmit} className="mt-3 space-y-2.5">
              <input
                type="text"
                value={quickClaim}
                onChange={(e) => setQuickClaim(e.target.value)}
                placeholder={
                  locale === "bn"
                    ? "ফেসবুক লিংক বা দাবির সারসংক্ষেপ লিখুন..."
                    : "Paste link or briefly describe claim..."
                }
                aria-label={
                  locale === "bn" ? "লিংক বা দাবি লিখুন" : "Link or claim summary"
                }
                className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/80"
              />
              <button
                type="submit"
                className="brand-bg inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>
                  {locale === "bn" ? "যাচাইয়ে পাঠান" : "Submit for Verification"}
                </span>
              </button>
            </form>
            <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
              <span className="text-muted">
                {locale === "bn"
                  ? "১০০% গোপনীয়তা নিশ্চিত"
                  : "100% anonymous tip-line"}
              </span>
              <Link
                href="/sources"
                className="brand-text inline-flex items-center gap-1 font-bold hover:underline"
              >
                <span>{locale === "bn" ? "সোর্সসমূহ" : "Sources"}</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
