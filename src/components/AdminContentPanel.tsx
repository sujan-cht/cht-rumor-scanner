"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Archive,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileCheck2,
  FileStack,
  Search,
  Trash2,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { VerdictBadge } from "./VerdictBadge";
import { getDistrictLabel } from "@/lib/constants";
import { formatBilingualDate } from "@/lib/i18n";
import type { FactCheckRecord, FactFileRecord } from "@/lib/types";

export function AdminContentPanel({
  factChecks,
  factFiles,
  trashCount,
  onEditFactCheck,
  onToggleFactCheckStatus,
  onToggleFactFileStatus,
  onMoveToTrash,
  onOpenTrash,
}: {
  factChecks: FactCheckRecord[];
  factFiles: Array<FactFileRecord & { entryCount?: number }>;
  trashCount: number;
  onEditFactCheck: (fc: FactCheckRecord) => void;
  onToggleFactCheckStatus: (fc: FactCheckRecord) => Promise<void>;
  onToggleFactFileStatus: (ff: FactFileRecord) => Promise<void>;
  onMoveToTrash: (entityType: "fact_check" | "fact_file", id: string, label: string) => Promise<void>;
  onOpenTrash: () => void;
}) {
  const { locale } = useLanguage();
  const [section, setSection] = useState<"fact_checks" | "fact_files">("fact_checks");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const q = query.trim().toLowerCase();

  const visibleFcs = factChecks.filter((fc) => {
    if (statusFilter !== "all" && fc.status !== statusFilter) return false;
    if (!q) return true;
    return [fc.titleBn, fc.titleEn, fc.slug, fc.district, fc.verdict]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  const visibleFfs = factFiles.filter((ff) => {
    if (statusFilter !== "all" && ff.status !== statusFilter) return false;
    if (!q) return true;
    return [ff.titleBn, ff.titleEn, ff.slug, ff.district]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="app-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSection("fact_checks")}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              section === "fact_checks" ? "brand-bg" : "surface-subtle"
            }`}
          >
            <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {locale === "bn" ? "ফ্যাক্ট-চেক" : "Fact-Checks"} ({factChecks.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSection("fact_files")}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              section === "fact_files" ? "brand-bg" : "surface-subtle"
            }`}
          >
            <FileStack className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {locale === "bn" ? "ফ্যাক্ট ফাইল" : "Fact Files"} ({factFiles.length})
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenTrash}
          className="surface-subtle inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold hover:border-amber-600"
        >
          <Archive className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          <span>
            {locale === "bn" ? `ট্র্যাশ দেখুন (${trashCount})` : `View Trash (${trashCount})`}
          </span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="text-muted pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={locale === "bn" ? "শিরোনাম, স্লাগ বা জেলা খুঁজুন..." : "Filter by headline, slug, or district..."}
            className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] py-2 pr-3 pl-9 text-xs sm:text-sm"
          />
        </div>
        <select
          aria-label="Filter content status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-semibold"
        >
          <option value="all">{locale === "bn" ? "সব স্ট্যাটাস" : "All statuses"}</option>
          <option value="published">{locale === "bn" ? "প্রকাশিত (Published)" : "Published"}</option>
          <option value="needs_review">{locale === "bn" ? "রিভিউ প্রয়োজন" : "Needs review"}</option>
          <option value="draft">{locale === "bn" ? "ড্রাফট (Draft)" : "Draft"}</option>
        </select>
      </div>

      {section === "fact_checks" ? (
        visibleFcs.length === 0 ? (
          <p className="app-card text-muted rounded-2xl p-8 text-center text-sm">
            {locale === "bn" ? "কোনো ফ্যাক্ট-চেক পাওয়া যায়নি।" : "No fact-checks found."}
          </p>
        ) : (
          <div className="space-y-3">
            {visibleFcs.map((fc) => (
              <article key={fc.id} className="app-card space-y-2.5 rounded-2xl p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <VerdictBadge verdict={fc.verdict} locale={locale} size="xs" />
                    <span
                      className={`rounded px-2 py-0.5 font-bold uppercase ${
                        fc.status === "published"
                          ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                          : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {fc.status}
                    </span>
                    <span className="text-muted">
                      {getDistrictLabel(fc.district, locale)} • {formatBilingualDate(fc.firstPublishedAt, locale)}
                    </span>
                  </div>
                  <span className="text-muted font-mono text-[11px]">{fc.slug}</span>
                </div>

                <div>
                  <h3 className="font-display text-base font-bold leading-snug">
                    {locale === "bn" ? fc.titleBn : fc.titleEn}
                  </h3>
                  <p className="text-muted mt-1 line-clamp-2 text-xs leading-relaxed">
                    {locale === "bn" ? fc.summaryBn : fc.summaryEn}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                  <span className="text-muted">{fc.authorName}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {fc.status === "published" && (
                      <Link
                        href={`/fact-checks/${fc.slug}`}
                        target="_blank"
                        className="surface-subtle inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 py-1 font-bold hover:border-[var(--brand-primary)]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        {locale === "bn" ? "দেখুন" : "View"}
                      </Link>
                    )}
                    <button
                      type="button"
                      disabled={busyId === fc.id}
                      onClick={() => onEditFactCheck(fc)}
                      className="surface-subtle inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 py-1 font-bold hover:border-[var(--brand-primary)]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      {locale === "bn" ? "এডিট" : "Edit"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === fc.id}
                      onClick={() => runAction(fc.id, () => onToggleFactCheckStatus(fc))}
                      className="surface-subtle inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 py-1 font-bold"
                    >
                      {fc.status === "published" ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          {locale === "bn" ? "ড্রাফট করুন" : "Unpublish"}
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          {locale === "bn" ? "প্রকাশ করুন" : "Publish"}
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === fc.id}
                      onClick={() =>
                        runAction(fc.id, () =>
                          onMoveToTrash("fact_check", fc.id, locale === "bn" ? fc.titleBn : fc.titleEn)
                        )
                      }
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-red-700/35 bg-red-500/10 px-2.5 py-1 font-bold text-red-700 hover:bg-red-500/20 dark:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {locale === "bn" ? "ট্র্যাশে পাঠান" : "Move to Trash"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      ) : visibleFfs.length === 0 ? (
        <p className="app-card text-muted rounded-2xl p-8 text-center text-sm">
          {locale === "bn" ? "কোনো ফ্যাক্ট ফাইল পাওয়া যায়নি।" : "No fact files found."}
        </p>
      ) : (
        <div className="space-y-3">
          {visibleFfs.map((ff) => (
            <article key={ff.id} className="app-card space-y-2.5 rounded-2xl p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 font-bold uppercase ${
                      ff.status === "published"
                        ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                        : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                    }`}
                  >
                    {ff.status}
                  </span>
                  <span className="text-muted">
                    {getDistrictLabel(ff.district, locale)} • {ff.entryCount ?? 0}{" "}
                    {locale === "bn" ? "টি এন্ট্রি" : "entries"} • {formatBilingualDate(ff.lastUpdatedAt, locale)}
                  </span>
                </div>
                <span className="text-muted font-mono text-[11px]">{ff.slug}</span>
              </div>
              <h3 className="font-display text-base font-bold leading-snug">
                {locale === "bn" ? ff.titleBn : ff.titleEn}
              </h3>
              <p className="text-muted line-clamp-2 text-xs">
                {locale === "bn" ? ff.subtitleBn : ff.subtitleEn}
              </p>
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                {ff.status === "published" && (
                  <Link
                    href={`/fact-files/${ff.slug}`}
                    target="_blank"
                    className="surface-subtle inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 py-1 font-bold"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    {locale === "bn" ? "দেখুন" : "View"}
                  </Link>
                )}
                <button
                  type="button"
                  disabled={busyId === ff.id}
                  onClick={() => runAction(ff.id, () => onToggleFactFileStatus(ff))}
                  className="surface-subtle inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 py-1 font-bold"
                >
                  {ff.status === "published" ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      {locale === "bn" ? "ড্রাফট করুন" : "Unpublish"}
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {locale === "bn" ? "প্রকাশ করুন" : "Publish"}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={busyId === ff.id}
                  onClick={() =>
                    runAction(ff.id, () =>
                      onMoveToTrash("fact_file", ff.id, locale === "bn" ? ff.titleBn : ff.titleEn)
                    )
                  }
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-red-700/35 bg-red-500/10 px-2.5 py-1 font-bold text-red-700 hover:bg-red-500/20 dark:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {locale === "bn" ? "ট্র্যাশে পাঠান" : "Move to Trash"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
