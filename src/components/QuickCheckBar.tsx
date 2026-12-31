"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SearchCheck, Send } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export function QuickCheckBar() {
  const { locale } = useLanguage();
  const router = useRouter();
  const [value, setValue] = useState("");

  const handleAnalyze = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      router.push("/scanner?tab=analyze");
      return;
    }
    const isUrl = /^https?:\/\//i.test(trimmed);
    const param = isUrl
      ? `url=${encodeURIComponent(trimmed)}`
      : `q=${encodeURIComponent(trimmed)}`;
    router.push(`/scanner?tab=analyze&${param}`);
  };

  const handleReport = () => {
    const trimmed = value.trim();
    if (!trimmed) {
      router.push("/submit");
      return;
    }
    const isUrl = /^https?:\/\//i.test(trimmed);
    const param = isUrl
      ? `url=${encodeURIComponent(trimmed)}`
      : `text=${encodeURIComponent(trimmed)}`;
    router.push(`/submit?${param}`);
  };

  return (
    <section className="app-card rounded-2xl p-4 sm:p-5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-sm font-bold sm:text-base">
          {locale === "bn"
            ? "তাৎক্ষণিক গুজব বা বিদ্বেষমূলক পোস্ট যাচাই করুন"
            : "Quick-Check Any Suspect Post or Link"}
        </h2>
        <span className="text-muted text-[11px] font-medium">
          {locale === "bn"
            ? "অফলাইন হ্যান্ডবুক বিশ্লেষক • ১-ক্লিকে অ্যাডমিন অ্যালার্ট"
            : "Offline handbook analyzer • 1-tap Admin Alert"}
        </span>
      </div>
      <form onSubmit={handleAnalyze} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="quick-check-input" className="sr-only">
          {locale === "bn" ? "সন্দেহভাজন লেখা বা লিংক পেস্ট করুন" : "Paste suspect text or URL"}
        </label>
        <input
          id="quick-check-input"
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={
            locale === "bn"
              ? "ফেসবুক, ইউটিউব, হোয়াটসঅ্যাপ পোস্টের লেখা বা https:// লিংক পেস্ট করুন..."
              : "Paste a Facebook/WhatsApp rumor caption or https:// link..."
          }
          className="min-h-11 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="brand-bg inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition active:scale-[0.98] sm:flex-none"
          >
            <SearchCheck className="h-4 w-4" aria-hidden="true" />
            <span>{locale === "bn" ? "বিশ্লেষণ" : "Analyze"}</span>
          </button>
          <button
            type="button"
            onClick={handleReport}
            className="surface-subtle inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition hover:border-[var(--brand-primary)] active:scale-[0.98] sm:flex-none"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{locale === "bn" ? "রিপোর্ট" : "Report"}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
