"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Database,
  ExternalLink,
  FileSearch,
  FolderArchive,
  Microscope,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { getDistrictLabel } from "@/lib/constants";
import { PARTNER_SOURCES, TACTIC_META } from "@/lib/editorial-data";
import type { TacticKey } from "@/lib/editorial-types";
import { safeHref } from "@/lib/sanitize";

export function SourcesClient({
  totalCount,
  byDistrict,
  byTactic,
  bySource,
}: {
  totalCount: number;
  byDistrict: Array<{ key: string; count: number }>;
  byTactic: Array<{ key: TacticKey; count: number }>;
  bySource: Array<{ name: string; count: number }>;
}) {
  const { locale } = useLanguage();
  const maxDist = Math.max(1, ...byDistrict.map((d) => d.count));
  const maxTactic = Math.max(1, ...byTactic.map((t) => t.count));
  const sourceCountMap = new Map(bySource.map((s) => [s.name.toLowerCase(), s.count]));

  const toBn = (n: number) =>
    locale === "bn"
      ? String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)])
      : String(n);

  const tools = [
    {
      href: "/scanner",
      icon: Microscope,
      bn: "ফরেনসিক স্ক্যানার ল্যাব",
      en: "Forensic Scanner Lab",
      descBn: "রিভার্স সার্চ, EXIF/ELA, ডিপফেক ও কীফ্রেম বিশ্লেষণ (A–F)।",
      descEn: "Reverse image, EXIF/ELA, deepfake & URL analysis tools (A–F).",
    },
    {
      href: "/fact-files",
      icon: FolderArchive,
      bn: "ফ্যাক্ট ফাইলস (ডসিয়ার)",
      en: "Fact Files (Dossiers)",
      descBn: "থিমভিত্তিক অপতথ্যের সংরক্ষিত নথি ও প্রমাণপত্র।",
      descEn: "Curated thematic dossiers on recurring CHT disinformation.",
    },
    {
      href: "/i-unit",
      icon: FileSearch,
      bn: "তদন্তমূলক প্রতিবেদন (i-Unit)",
      en: "Investigative Unit",
      descBn: "গভীর অনুসন্ধান ও সমন্বিত অপপ্রচার নেটওয়ার্ক প্রতিবেদন।",
      descEn: "In-depth research on coordinated disinformation networks.",
    },
    {
      href: "/archive",
      icon: Database,
      bn: "সম্পূর্ণ আর্কাইভ",
      en: "Full Archive",
      descBn: "উন্নত ফিল্টারসহ সকল প্রকাশিত ফ্যাক্ট-চেকের তালিকা।",
      descEn: "Searchable database of every verified entry.",
    },
    {
      href: "/analytics",
      icon: BarChart3,
      bn: "বিশ্লেষণ ও পরিসংখ্যান",
      en: "Analytics & Stats",
      descBn: "প্ল্যাটফর্ম, জেলা ও ভার্ডিক্টভিত্তিক প্রবণতার চিত্র।",
      descEn: "Interactive breakdowns by verdict, platform, and district.",
    },
    {
      href: "/literacy",
      icon: BookOpen,
      bn: "মিডিয়া লিটারেসি হাব",
      en: "Media Literacy Hub",
      descBn: "মিস/ডিস/ম্যালইনফরমেশন গাইড ও ৪-ধাপের যাচাই চেকলিস্ট।",
      descEn: "Practical verification checklist and disinformation guide.",
    },
  ];

  return (
    <div className="mx-auto max-w-[1120px] space-y-8 px-3.5 py-6 sm:px-6 sm:py-8">
      <header>
        <h1 className="text-2xl font-bold text-[var(--ink-primary)] sm:text-[28px]">
          {locale === "bn"
            ? "সোর্স ডিরেক্টরি ও সিএইচটি তথ্য-চিত্র"
            : "Sources Directory & CHT Insights"}
        </h1>
        <p className="text-muted mt-1 max-w-2xl text-[13.5px] sm:text-sm">
          {locale === "bn"
            ? "পার্বত্য চট্টগ্রামের অপতথ্য প্রতিরোধে যুক্ত স্বাধীন ফ্যাক্ট-চেকিং উৎস, জেলাভিত্তিক পরিসংখ্যান এবং সম্পাদকীয় টুলসমূহ।"
            : "Trusted verification partners, CHT disinformation breakdown, and editorial investigation desks."}
        </p>
      </header>

      {/* Partner Sources Directory (clickable to filter home feed) */}
      <section>
        <h2 className="mb-3 text-base font-bold text-[var(--ink-primary)] sm:text-lg">
          {locale === "bn" ? "সহযোগী ফ্যাক্ট-চেকিং উৎসসমূহ" : "Verification Partner Sources"}
        </h2>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {PARTNER_SOURCES.map((src) => {
            const count = sourceCountMap.get(src.name.toLowerCase()) || 0;
            return (
              <div
                key={src.id}
                className="app-card flex flex-col justify-between rounded-2xl p-4 transition hover:border-[#0F4C5C]/50 dark:hover:border-[#38BDF8]/50"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white"
                        style={{ backgroundColor: src.accentColor }}
                      >
                        {src.badgeCode}
                      </span>
                      <div>
                        <h3 className="text-[15px] font-bold text-[var(--ink-primary)]">
                          {locale === "bn" ? src.nameBn : src.name}
                        </h3>
                        <span className="text-muted text-[11.5px]">
                          {locale === "bn"
                            ? `${toBn(count)}টি যাচাইকৃত রিপোর্ট`
                            : `${count} verified reports`}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="text-muted mt-3 text-[13px] leading-relaxed">
                    {locale === "bn" ? src.focusBn : src.focusEn}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <Link
                    href={`/?source=${encodeURIComponent(src.name.toLowerCase())}`}
                    className="brand-text inline-flex min-h-9 items-center gap-1 text-xs font-bold hover:underline"
                  >
                    <span>
                      {locale === "bn" ? "ফিডে ফিল্টার করুন" : "Filter in Feed"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <a
                    href={safeHref(src.website)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted inline-flex min-h-9 items-center gap-1 text-xs font-semibold hover:text-[var(--ink-primary)]"
                  >
                    <span>{locale === "bn" ? "ওয়েবসাইট" : "Site"}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* CHT Disinformation Insights Widget */}
      <section className="app-card rounded-2xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--ink-primary)] sm:text-lg">
            {locale === "bn"
              ? "সিএইচটি অপতথ্য প্রবণতা ও পরিসংখ্যান"
              : "CHT Disinformation Insights"}
          </h2>
          <span className="text-muted text-xs font-semibold">
            {locale === "bn"
              ? `মোট ${toBn(totalCount)}টি প্রকাশিত ফ্যাক্ট-চেক`
              : `Based on ${totalCount} published fact-checks`}
          </span>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* By District */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              {locale === "bn" ? "জেলাভিত্তিক গুজবের সংখ্যা" : "Debunked Rumors by District"}
            </h3>
            <ul className="space-y-2.5">
              {byDistrict.map((d) => {
                const pct = Math.round((d.count / maxDist) * 100);
                return (
                  <li key={d.key}>
                    <div className="mb-1 flex justify-between text-[13px] font-semibold">
                      <span>{getDistrictLabel(d.key, locale)}</span>
                      <span className="font-mono text-xs">{toBn(d.count)}</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className="h-full rounded-full bg-[#0F4C5C] dark:bg-[#38BDF8]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* By Tactic */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              {locale === "bn" ? "প্রচারের প্রধান কৌশল" : "Disinformation Tactics"}
            </h3>
            <ul className="space-y-2.5">
              {byTactic.map((t) => {
                const meta = TACTIC_META[t.key];
                const pct = Math.round((t.count / maxTactic) * 100);
                return (
                  <li key={t.key}>
                    <div className="mb-1 flex justify-between text-[13px] font-semibold">
                      <span>{locale === "bn" ? meta.bn : meta.en}</span>
                      <span className="font-mono text-xs">{toBn(t.count)}</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: meta.color }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* Editorial & Forensic Tools Directory */}
      <section>
        <h2 className="mb-3 text-base font-bold text-[var(--ink-primary)] sm:text-lg">
          {locale === "bn" ? "গবেষণা ও সম্পাদকীয় ডেস্ক" : "Research & Forensic Tools"}
        </h2>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className="app-card group flex items-start gap-3 rounded-2xl p-4 transition hover:border-[#0F4C5C]/50 dark:hover:border-[#38BDF8]/50"
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F4C5C]/10 text-[#0F4C5C] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[14.5px] font-bold text-[var(--ink-primary)] group-hover:text-[#0F4C5C] dark:group-hover:text-[#38BDF8]">
                    {locale === "bn" ? tool.bn : tool.en}
                  </h3>
                  <p className="text-muted mt-0.5 text-[12.5px] leading-snug">
                    {locale === "bn" ? tool.descBn : tool.descEn}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-[var(--ink-secondary)]">
            <ShieldCheck className="brand-text h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {locale === "bn"
                ? "সম্পাদক বা অ্যাডমিন? ট্রায়াজ, কনটেন্ট ম্যানেজার ও ট্র্যাশ প্যানেলে প্রবেশ করুন।"
                : "Editor or Admin? Access Triage, Content Manager & Trash Desk."}
            </span>
          </div>
          <Link href="/admin" className="brand-text font-bold hover:underline">
            {locale === "bn" ? "অ্যাডমিন প্যানেল →" : "Admin Desk →"}
          </Link>
        </div>
      </section>
    </div>
  );
}
