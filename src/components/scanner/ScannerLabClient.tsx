"use client";

import { useState, type KeyboardEvent } from "react";
import { Film, Globe, ImageIcon, Radar, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { TabApiAndAi } from "./TabApiAndAi";
import { TabFeedScanner } from "./TabFeedScanner";
import { TabImageForensics } from "./TabImageForensics";
import { TabUrlForensics } from "./TabUrlForensics";
import { TabVideoKeyframes } from "./TabVideoKeyframes";

const TABS = [
  { id: "feeds", icon: Radar, bn: "A. লাইভ ফিড ও ন্যারেটিভ", en: "A. Live Feeds & Clusters" },
  { id: "image", icon: ImageIcon, bn: "B. ছবি ও ফটোকার্ড ফরেনসিক", en: "B. Image & Photocard Lab" },
  { id: "video", icon: Film, bn: "C. ভিডিও কিফ্রেম ও রিভার্স", en: "C. Video Keyframes" },
  { id: "url", icon: Globe, bn: "D. URL, RDAP ও আর্কাইভ", en: "D. URL, RDAP & Archive" },
  { id: "ai", icon: Sparkles, bn: "E. Fact-Check API ও AI", en: "E. API & Gemini Assist" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function ScannerLabClient() {
  const { locale } = useLanguage();
  const [active, setActive] = useState<TabId>("feeds");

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
      {/* Single-row scrollable accessible tablist per Modern Web Guidance */}
      <div
        role="tablist"
        aria-label={locale === "bn" ? "স্ক্যানার ল্যাব টুলস" : "Scanner Lab forensic tools"}
        onKeyDown={handleKeyDown}
        className="flex overflow-x-auto border-b border-[var(--border-subtle)]"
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
              className={`relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-3 text-xs font-bold transition sm:text-sm ${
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
        {active === "feeds" && <TabFeedScanner />}
        {active === "image" && <TabImageForensics />}
        {active === "video" && <TabVideoKeyframes />}
        {active === "url" && <TabUrlForensics />}
        {active === "ai" && <TabApiAndAi />}
      </div>
    </div>
  );
}
