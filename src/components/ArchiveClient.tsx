"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, Printer, Search } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { VerdictBadge } from "./VerdictBadge";
import {
  DISTRICTS,
  MEDIA_TYPES,
  PLATFORMS,
  TOPIC_FILTERS,
  VERDICTS,
  VERDICT_KEYS,
  getDistrictLabel,
  getMediaTypeLabel,
} from "@/lib/constants";
import { formatBilingualDate } from "@/lib/i18n";

interface ArchiveItem {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  verdict: string;
  district: string;
  mediaType: string;
  platformsJson: string;
  firstPublishedAt: string;
  authorName: string;
  isDemoTemplate: boolean;
}

export function ArchiveClient() {
  const { locale } = useLanguage();
  const sp = useSearchParams();

  const [q, setQ] = useState(sp.get("q") || "");
  const [district, setDistrict] = useState(sp.get("district") || "all");
  const [verdict, setVerdict] = useState(sp.get("verdict") || "all");
  const [platform, setPlatform] = useState(sp.get("platform") || "all");
  const [mediaType, setMediaType] = useState(sp.get("mediaType") || "all");
  const [topic, setTopic] = useState(sp.get("topic") || "all");
  const [from, setFrom] = useState(sp.get("from") || "");
  const [to, setTo] = useState(sp.get("to") || "");
  const [page, setPage] = useState(1);

  const [loadedKey, setLoadedKey] = useState("");
  const [items, setItems] = useState<ArchiveItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const buildQueryString = useCallback(
    (includePage = true) => {
      const p = new URLSearchParams();
      if (q.trim()) p.set("q", q.trim());
      if (district !== "all") p.set("district", district);
      if (verdict !== "all") p.set("verdict", verdict);
      if (platform !== "all") p.set("platform", platform);
      if (mediaType !== "all") p.set("mediaType", mediaType);
      if (topic !== "all") p.set("topic", topic);
      if (from) p.set("from", from);
      if (to) p.set("to", to);
      if (includePage) {
        p.set("page", String(page));
        p.set("limit", "10");
      }
      return p.toString();
    },
    [q, district, verdict, platform, mediaType, topic, from, to, page]
  );

  const currentKey = buildQueryString(true);
  const loading = loadedKey !== currentKey;

  useEffect(() => {
    let cancelled = false;
    const key = currentKey;
    fetch(`/api/fact-checks?${key}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) {
          setItems(d.items || []);
          setTotal(d.total || 0);
          setTotalPages(d.totalPages || 1);
          setLoadedKey(key);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadedKey(key);
      });
    return () => {
      cancelled = true;
    };
  }, [currentKey]);

  const exportBase = buildQueryString(false);

  return (
    <div className="space-y-6">
      {/* Facet Filter Bar */}
      <section className="no-print surface-card space-y-4 rounded-xl p-5">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="md:col-span-2">
            <label htmlFor="arch-q" className="block text-xs font-bold">
              {locale === "bn" ? "শিরোনাম বা দাবি অনুসন্ধান" : "Full-Text Search"}
            </label>
            <div className="relative mt-1">
              <Search className="text-muted pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
              <input
                id="arch-q"
                type="search"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder={locale === "bn" ? "কিওয়ার্ড লিখুন..." : "Search headlines or claims..."}
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2 pr-3 pl-9 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="arch-district" className="block text-xs font-bold">
              {locale === "bn" ? "জেলা" : "District"}
            </label>
            <select
              id="arch-district"
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setPage(1);
              }}
              className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 py-2 text-sm"
            >
              <option value="all">{locale === "bn" ? "সকল জেলা" : "All Districts"}</option>
              {DISTRICTS.map((d) => (
                <option key={d.key} value={d.key}>
                  {locale === "bn" ? d.labelBn : d.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="arch-verdict" className="block text-xs font-bold">
              {locale === "bn" ? "রায়" : "Verdict"}
            </label>
            <select
              id="arch-verdict"
              value={verdict}
              onChange={(e) => {
                setVerdict(e.target.value);
                setPage(1);
              }}
              className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 py-2 text-sm"
            >
              <option value="all">{locale === "bn" ? "সকল রায়" : "All Verdicts"}</option>
              {VERDICT_KEYS.map((k) => (
                <option key={k} value={k}>
                  {locale === "bn" ? VERDICTS[k].labelBn : VERDICTS[k].labelEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="arch-platform" className="block text-xs font-bold">
              {locale === "bn" ? "প্ল্যাটফর্ম" : "Platform"}
            </label>
            <select
              id="arch-platform"
              value={platform}
              onChange={(e) => {
                setPlatform(e.target.value);
                setPage(1);
              }}
              className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 py-2 text-sm"
            >
              <option value="all">{locale === "bn" ? "সব প্ল্যাটফর্ম" : "All Platforms"}</option>
              {PLATFORMS.map((p) => (
                <option key={p.key} value={p.key}>
                  {locale === "bn" ? p.labelBn : p.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="arch-media" className="block text-xs font-bold">
              {locale === "bn" ? "মিডিয়ার ধরন" : "Media Type"}
            </label>
            <select
              id="arch-media"
              value={mediaType}
              onChange={(e) => {
                setMediaType(e.target.value);
                setPage(1);
              }}
              className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 py-2 text-sm"
            >
              <option value="all">{locale === "bn" ? "সব ধরন" : "All Media Types"}</option>
              {MEDIA_TYPES.map((m) => (
                <option key={m.key} value={m.key}>
                  {locale === "bn" ? m.labelBn : m.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="arch-topic" className="block text-xs font-bold">
              {locale === "bn" ? "বিষয় ট্যাগ" : "Topic Tag"}
            </label>
            <select
              id="arch-topic"
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                setPage(1);
              }}
              className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 py-2 text-sm"
            >
              <option value="all">{locale === "bn" ? "সব বিষয়" : "All Topics"}</option>
              {TOPIC_FILTERS.filter((t) => t.kind === "topic").map((t) => (
                <option key={t.key} value={t.key}>
                  {locale === "bn" ? t.labelBn : t.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="arch-from" className="block text-xs font-bold">From</label>
              <input
                id="arch-from"
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
                }}
                className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="arch-to" className="block text-xs font-bold">To</label>
              <input
                id="arch-to"
                type="date"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(1);
                }}
                className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2 py-2 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Export Bundle Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          <p className="text-muted text-xs font-semibold">
            {loading
              ? locale === "bn"
                ? "খোঁজা হচ্ছে..."
                : "Loading..."
              : `${total} ${locale === "bn" ? "টি রেকর্ড পাওয়া গেছে" : "matching records"}`}
          </p>
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <a
              href={`/api/archive/export?format=csv&${exportBase}`}
              download
              className="surface-subtle inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 hover:border-[var(--brand-primary)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> CSV
            </a>
            <a
              href={`/api/archive/export?format=json&${exportBase}`}
              download
              className="surface-subtle inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 hover:border-[var(--brand-primary)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> JSON
            </a>
            <a
              href={`/api/archive/export?format=jsonld&${exportBase}`}
              download
              className="surface-subtle inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 hover:border-[var(--brand-primary)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> ClaimReview JSON-LD
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="brand-bg inline-flex items-center gap-1.5 rounded-md px-3 py-1.5"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              {locale === "bn" ? "ভিডিও রিসার্চ ব্রিফ (PDF)" : "Video Research Brief (PDF)"}
            </button>
          </div>
        </div>
      </section>

      {/* Accessible Responsive Results Table */}
      <section className="surface-card rounded-xl p-4 sm:p-5">
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Archive results">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <caption className="sr-only">
              Filtered CHT Rumor Scanner archive records
            </caption>
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs uppercase tracking-wider">
                <th scope="col" className="py-2.5 pr-4">{locale === "bn" ? "শিরোনাম" : "Headline"}</th>
                <th scope="col" className="py-2.5 pr-4">{locale === "bn" ? "রায়" : "Verdict"}</th>
                <th scope="col" className="py-2.5 pr-4">{locale === "bn" ? "জেলা" : "District"}</th>
                <th scope="col" className="py-2.5 pr-4">{locale === "bn" ? "মিডিয়া" : "Media"}</th>
                <th scope="col" className="py-2.5">{locale === "bn" ? "প্রকাশের তারিখ" : "Published"}</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && !loading ? (
                <tr>
                  <td colSpan={5} className="text-muted py-10 text-center text-sm">
                    {locale === "bn"
                      ? "নির্বাচিত ফিল্টারে কোনো রেকর্ড পাওয়া যায়নি।"
                      : "No records matched your current filters."}
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="border-b border-[var(--border-subtle)]/60 align-top">
                    <th scope="row" className="max-w-md py-3 pr-4 font-semibold">
                      <Link href={`/fact-checks/${item.slug}`} className="hover:text-[var(--brand-primary)] hover:underline">
                        {locale === "bn" ? item.titleBn : item.titleEn}
                      </Link>
                      <p className="text-muted mt-0.5 line-clamp-1 text-xs font-normal">
                        {locale === "bn" ? item.summaryBn : item.summaryEn}
                      </p>
                    </th>
                    <td className="py-3 pr-4">
                      <VerdictBadge verdict={item.verdict} locale={locale} size="xs" short />
                    </td>
                    <td className="py-3 pr-4 text-xs whitespace-nowrap">
                      {getDistrictLabel(item.district, locale)}
                    </td>
                    <td className="py-3 pr-4 text-xs whitespace-nowrap">
                      {getMediaTypeLabel(item.mediaType, locale)}
                    </td>
                    <td className="text-muted py-3 text-xs whitespace-nowrap">
                      {formatBilingualDate(item.firstPublishedAt, locale)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="no-print mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-xs font-semibold">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-[var(--border-subtle)] px-3 py-1.5 disabled:opacity-40"
            >
              {locale === "bn" ? "পূর্ববর্তী" : "Previous"}
            </button>
            <span>
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-[var(--border-subtle)] px-3 py-1.5 disabled:opacity-40"
            >
              {locale === "bn" ? "পরবর্তী" : "Next"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
