"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bookmark, Plus, Search, ShieldCheck } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useEditorial } from "./EditorialProvider";
import { useLanguage } from "./LanguageProvider";
import { ThemeToggle } from "./ThemeToggle";
import { SITE_NAME_BN, SITE_NAME_EN, UI_STRINGS, t } from "@/lib/i18n";

export function SiteHeader() {
  const { locale, toggleLocale } = useLanguage();
  const { savedItems, setSavedOpen } = useEditorial();
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: "/", bn: "হোম", en: "Home" },
    { href: "/trending", bn: "ট্রেন্ডিং", en: "Trending" },
    { href: "/sources", bn: "সোর্সসমূহ", en: "Sources" },
    { href: "/literacy", bn: "মিডিয়া লিটারেসি", en: "Literacy" },
  ];

  // Global keyboard shortcut `/` focuses search input on home or routes to /
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      const searchEl = document.getElementById("editorial-search-input") as HTMLInputElement | null;
      if (searchEl) {
        searchEl.focus();
        searchEl.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        router.push("/?focus=search");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  const handleSearchShortcut = () => {
    const searchEl = document.getElementById("editorial-search-input") as HTMLInputElement | null;
    if (searchEl) {
      searchEl.focus();
    } else {
      router.push("/?focus=search");
    }
  };

  return (
    <header className="safe-pt sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur-md">
      <a href="#main-content" className="skip-link">
        {t(UI_STRINGS.nav.skipToMain, locale)}
      </a>

      <div className="mx-auto flex h-[60px] max-w-[1360px] items-center justify-between gap-2 px-2.5 sm:h-16 sm:px-6">
        {/* Brand Left */}
        <Link
          href="/"
          className="flex min-w-0 shrink items-center gap-1.5 text-[var(--ink-primary)] no-underline sm:shrink-0 sm:gap-2.5"
        >
          <BrandLogo className="h-7 w-7 shrink-0 sm:h-9 sm:w-9" />
          <div className="min-w-0 leading-tight">
            <span className="block truncate text-[13.5px] font-bold tracking-tight sm:text-[17px]">
              {locale === "bn" ? SITE_NAME_BN : SITE_NAME_EN}
            </span>
            <span className="text-muted hidden text-[10px] font-bold uppercase tracking-[0.14em] sm:block">
              {locale === "bn" ? "সম্পাদকীয় ডেস্ক" : "EDITORIAL DESK"}
            </span>
          </div>
        </Link>

        {/* Center Clean Nav (Desktop >= 1024px) */}
        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative inline-flex h-16 items-center whitespace-nowrap px-3.5 text-sm font-semibold transition ${
                  active
                    ? "brand-text"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <span>{locale === "bn" ? item.bn : item.en}</span>
                {active && (
                  <span
                    className="absolute inset-x-3 bottom-0 h-[2.5px] rounded-t-full bg-[#0F4C5C] dark:bg-[#38BDF8]"
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {/* Desktop Search Shortcut (/) */}
          <button
            type="button"
            onClick={handleSearchShortcut}
            title={locale === "bn" ? "সার্চ করুন (/)" : "Search (/)"}
            aria-label={locale === "bn" ? "সার্চ করুন" : "Search fact-checks"}
            className="hidden h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-secondary)] transition hover:border-[var(--brand-primary)] hover:text-[var(--ink-primary)] lg:inline-flex"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>

          {/* Saved Offline Reading List Icon + Count */}
          <button
            type="button"
            onClick={() => setSavedOpen(true)}
            aria-label={
              locale === "bn"
                ? `সংরক্ষিত (${savedItems.length})`
                : `Saved offline (${savedItems.length})`
            }
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)] transition hover:border-[var(--brand-primary)] sm:h-10 sm:w-10"
          >
            <Bookmark
              className="h-4 w-4"
              fill={savedItems.length > 0 ? "currentColor" : "none"}
              aria-hidden="true"
            />
            {savedItems.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0F4C5C] px-1 text-[10px] font-bold text-white dark:bg-[#38BDF8] dark:text-[#0B1120]">
                {savedItems.length}
              </span>
            )}
          </button>

          {/* Prominent Desktop Submit CTA */}
          <Link
            href="/submit"
            className="brand-bg hidden h-10 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-bold transition lg:inline-flex"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{locale === "bn" ? "গুজব দিন" : "Submit Rumor"}</span>
          </Link>

          {/* Language Toggle Pill */}
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={locale === "bn" ? "Switch language to English" : "বাংলা ভাষায় পরিবর্তন করুন"}
            className="inline-flex h-9 items-center gap-0.5 whitespace-nowrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 text-[11px] font-bold text-[var(--ink-primary)] transition hover:border-[var(--brand-primary)] sm:h-10 sm:gap-1 sm:px-2.5 sm:text-xs"
          >
            <span className={locale === "bn" ? "brand-text" : "text-muted"}>বাং</span>
            <span className="text-muted" aria-hidden="true">/</span>
            <span className={locale === "en" ? "brand-text" : "text-muted"}>EN</span>
          </button>

          {/* Dark Mode Toggle */}
          <ThemeToggle />

          {/* Subtle Admin Icon Link */}
          <Link
            href="/admin"
            title={locale === "bn" ? "অ্যাডমিন প্যানেল" : "Admin Desk"}
            aria-label={locale === "bn" ? "অ্যাডমিন প্যানেল" : "Admin Desk"}
            className="hidden h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-secondary)] transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] sm:inline-flex"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
