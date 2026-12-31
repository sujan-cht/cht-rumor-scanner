"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Archive,
  BarChart3,
  BookOpenCheck,
  FileStack,
  FlaskConical,
  Home,
  LayoutGrid,
  Newspaper,
  SearchCheck,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { ThemeToggle } from "./ThemeToggle";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { locale, toggleLocale } = useLanguage();
  const [sheetOpen, setSheetOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const moreLinks = [
    {
      href: "/fact-files",
      icon: FileStack,
      bn: "চলমান ফ্যাক্ট ফাইল",
      en: "Living Fact Files",
    },
    {
      href: "/diy",
      icon: BookOpenCheck,
      bn: "ফ্যাক্ট-চেক হ্যান্ডবুক / DIY",
      en: "Fact-Check Handbook",
    },
    {
      href: "/i-unit",
      icon: SearchCheck,
      bn: "আই-ইউনিট তদন্ত",
      en: "i-Unit Investigations",
    },
    {
      href: "/analytics",
      icon: BarChart3,
      bn: "পরিসংখ্যান",
      en: "Analytics",
    },
    {
      href: "/archive",
      icon: Archive,
      bn: "পূর্ণ আর্কাইভ",
      en: "Full Archive",
    },
    {
      href: "/admin",
      icon: ShieldCheck,
      bn: "অ্যাডমিন ও অ্যালার্ট ইনবক্স",
      en: "Admin & Alerts",
    },
  ];

  return (
    <>
      {/* Fixed Bottom App Navigation Bar (Mobile / Tablet Portrait) */}
      <nav
        aria-label={locale === "bn" ? "অ্যাপ নেভিগেশন" : "App bottom navigation"}
        className="no-print safe-pb fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-card)]/92 shadow-[0_-6px_24px_rgba(15,23,42,0.08)] backdrop-blur-lg md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-end px-1 pt-1.5 pb-1.5">
          <Link
            href="/"
            aria-current={isActive("/") ? "page" : undefined}
            className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-bold transition active:scale-95 ${
              isActive("/") ? "brand-text" : "text-muted"
            }`}
          >
            <span className={`flex h-7 w-12 items-center justify-center rounded-full ${isActive("/") ? "bg-[#0f4c5c]/12 dark:bg-[#4fb3bf]/18" : ""}`}>
              <Home className="h-[19px] w-[19px]" aria-hidden="true" />
            </span>
            <span>{locale === "bn" ? "হোম" : "Home"}</span>
          </Link>

          <Link
            href="/fact-checks"
            aria-current={isActive("/fact-checks") ? "page" : undefined}
            className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-bold transition active:scale-95 ${
              isActive("/fact-checks") ? "brand-text" : "text-muted"
            }`}
          >
            <span className={`flex h-7 w-12 items-center justify-center rounded-full ${isActive("/fact-checks") ? "bg-[#0f4c5c]/12 dark:bg-[#4fb3bf]/18" : ""}`}>
              <Newspaper className="h-[19px] w-[19px]" aria-hidden="true" />
            </span>
            <span>{locale === "bn" ? "যাচাই" : "Checks"}</span>
          </Link>

          {/* Elevated Central Primary Action — Scanner Lab / Quick Check */}
          <Link
            href="/scanner"
            aria-current={isActive("/scanner") ? "page" : undefined}
            className="flex min-h-12 flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-bold transition active:scale-95"
          >
            <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0f4c5c] text-white shadow-md ring-4 ring-[var(--bg-card)]">
              <FlaskConical className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className={isActive("/scanner") ? "brand-text" : "text-muted"}>
              {locale === "bn" ? "স্ক্যানার" : "Scanner"}
            </span>
          </Link>

          <Link
            href="/submit"
            aria-current={isActive("/submit") ? "page" : undefined}
            className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-bold transition active:scale-95 ${
              isActive("/submit") ? "brand-text" : "text-muted"
            }`}
          >
            <span className={`flex h-7 w-12 items-center justify-center rounded-full ${isActive("/submit") ? "bg-[#0f4c5c]/12 dark:bg-[#4fb3bf]/18" : ""}`}>
              <Send className="h-[19px] w-[19px]" aria-hidden="true" />
            </span>
            <span>{locale === "bn" ? "রিপোর্ট" : "Report"}</span>
          </Link>

          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-expanded={sheetOpen}
            aria-controls="app-more-sheet"
            className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-bold transition active:scale-95 ${
              sheetOpen ? "brand-text" : "text-muted"
            }`}
          >
            <span className={`flex h-7 w-12 items-center justify-center rounded-full ${sheetOpen ? "bg-[#0f4c5c]/12 dark:bg-[#4fb3bf]/18" : ""}`}>
              <LayoutGrid className="h-[19px] w-[19px]" aria-hidden="true" />
            </span>
            <span>{locale === "bn" ? "আরও" : "More"}</span>
          </button>
        </div>
      </nav>

      {/* Bottom Sheet App Drawer */}
      {sheetOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-[2px] md:hidden"
          onClick={() => setSheetOpen(false)}
        >
          <div
            id="app-more-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={locale === "bn" ? "আরও মেনু" : "More navigation menu"}
            className="safe-pb w-full rounded-t-3xl border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 pt-3 pb-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-subtle)]" aria-hidden="true" />
            <div className="mb-4 flex items-center justify-between px-1">
              <h2 className="font-display text-lg font-bold">
                {locale === "bn" ? "সিএইচটি রিউমার স্ক্যানার মেনু" : "CHT Rumor Scanner Menu"}
              </h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label={locale === "bn" ? "বন্ধ করুন" : "Close menu"}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {moreLinks.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSheetOpen(false)}
                    className={`flex min-h-14 items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-bold transition active:scale-[0.98] ${
                      active
                        ? "border-[var(--brand-primary)] bg-[#0f4c5c]/10 brand-text"
                        : "border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 text-[var(--ink-primary)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="leading-snug">{locale === "bn" ? item.bn : item.en}</span>
                  </Link>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <button
                type="button"
                onClick={toggleLocale}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 text-xs font-bold"
              >
                <span>{locale === "bn" ? "ভাষা: বাংলা → English" : "Language: English → বাংলা"}</span>
              </button>
              <ThemeToggle />
            </div>

            <div className="text-muted mt-4 flex flex-wrap gap-x-4 gap-y-1.5 px-1 text-[11px] font-medium">
              <Link href="/transparency/methodology" onClick={() => setSheetOpen(false)} className="hover:underline">
                {locale === "bn" ? "যাচাই পদ্ধতি" : "Methodology"}
              </Link>
              <Link href="/transparency/verdicts" onClick={() => setSheetOpen(false)} className="hover:underline">
                {locale === "bn" ? "রায়ের সংজ্ঞা" : "Verdicts"}
              </Link>
              <Link href="/transparency/neutrality" onClick={() => setSheetOpen(false)} className="hover:underline">
                {locale === "bn" ? "নিরপেক্ষতা" : "Neutrality"}
              </Link>
              <Link href="/transparency/privacy" onClick={() => setSheetOpen(false)} className="hover:underline">
                {locale === "bn" ? "গোপনীয়তা" : "Privacy"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
