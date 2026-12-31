"use client";

import { useState, type KeyboardEvent } from "react";
import { Film, Globe, ImageIcon, Radar, ShieldAlert, Sparkles } from "lucide-react";
import { ClaimAnalyzer } from "@/components/ClaimAnalyzer";
import { useLanguage } from "@/components/LanguageProvider";
import { TabApiAndAi } from "./TabApiAndAi";
import { TabFeedScanner } from "./TabFeedScanner";
import { TabImageForensics } from "./TabImageForensics";
import { TabUrlForensics } from "./TabUrlForensics";
import { TabVideoKeyframes } from "./TabVideoKeyframes";

const TABS = [
  { id: "analyze", icon: ShieldAlert, bn: "A. দ্রুত দাবি ও বিদ্বেষ বিশ্লেষক", en: "A. Quick Claim Analyzer" },
  { id: "feeds", icon: Radar, bn: "B. লাইভ ফিড ও অ্যালার্ট", en: "B. Live Feeds & Alerts" },
  { id: "image", icon: ImageIcon, bn: "C. ছবি ও ফটোকার্ড ফরেনসিক", en: "C. Image & Photocard Lab" },
  { id: "video", icon: Film, bn: "D. ভিডিও কিফ্রেম ও রিভার্স", en: "D. Video Keyframes" },
  { id: "url", icon: Globe, bn: "E. URL, RDAP ও আর্কাইভ", en: "E. URL, RDAP & Archive" },
  { id: "ai", icon: Sparkles, bn: "F. Fact-Check API ও AI", en: "F. API & Gemini Assist" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function ScannerLabClient({
  initialTab = "analyze",
  initialQuery = "",
  initialUrl = "",
}: {
  initialTab?: string;
  initialQuery?: string;
  initialUrl?: string;
}) {
  const { locale } = useLanguage();
  const validTab = TABS.some((t) => t.id === initialTab) ? (initialTab as TabId) : "analyze";
  const [active, setActive] = useState<TabId>(validTab);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = TABS.findIndex((t) => t.id === active);
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setActive(TABS[(idx + 1) % TABS.length].id);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setActive(TABS[(idx - 1 + TABS.length) % TABS.length].id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Single-row scrollable pill/underline app tablist */}
      <div
        role="tablist"
        aria-label={locale === "bn" ? "স্ক্যানার ল্যাব টুলস" : "Scanner Lab forensic tools"}
        onKeyDown={handleKeyDown}
        className="scrollbar-none flex gap-1 overflow-x-auto border-b border-[var(--border-subtle)]"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActive(tab.id)}
              className={`relative inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap px-3.5 py-2.5 text-xs font-bold transition sm:px-4 sm:text-sm ${
                isSelected
                  ? "brand-text"
                  : "text-muted hover:text-[var(--ink-primary)]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{locale === "bn" ? tab.bn : tab.en}</span>
              {isSelected && (
                <span
                  className="absolute inset-x-0 bottom-0 border-b-[3px] border-[var(--brand-primary)]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab panels */}
      <div role="tabpanel" aria-labelledby={`tab-${active}`} tabIndex={0}>
        {active === "analyze" && <ClaimAnalyzer initialText={initialQuery} initialUrl={initialUrl} />}
        {active === "feeds" && <TabFeedScanner />}
        {active === "image" && <TabImageForensics />}
        {active === "video" && <TabVideoKeyframes />}
        {active === "url" && <TabUrlForensics />}
        {active === "ai" && <TabApiAndAi />}
      </div>
    </div>
  );
}
