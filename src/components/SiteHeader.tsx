"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search, ShieldCheck } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { ThemeToggle } from "./ThemeToggle";
import { SITE_NAME_BN, SITE_NAME_EN, UI_STRINGS, t } from "@/lib/i18n";

export function SiteHeader() {
  const { locale, toggleLocale } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const navItems = [
    { href: "/", label: t(UI_STRINGS.nav.home, locale) },
    { href: "/fact-checks", label: t(UI_STRINGS.nav.factChecks, locale) },
    { href: "/fact-files", label: t(UI_STRINGS.nav.factFiles, locale) },
    { href: "/scanner", label: t(UI_STRINGS.nav.scannerLab, locale) },
    { href: "/i-unit", label: t(UI_STRINGS.nav.iUnit, locale) },
    { href: "/analytics", label: t(UI_STRINGS.nav.analytics, locale) },
    { href: "/archive", label: t(UI_STRINGS.nav.archive, locale) },
    { href: "/submit", label: t(UI_STRINGS.nav.submitTip, locale) },
  ];

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/archive");
      return;
    }
    router.push(`/archive?q=${encodeURIComponent(trimmed)}`);
    setSearchOpen(false);
  };

  return (
    <header className="safe-pt sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/92 backdrop-blur-lg">
      <a href="#main-content" className="skip-link">
        {t(UI_STRINGS.nav.skipToMain, locale)}
      </a>

      {/* Top App Bar / Masthead */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3.5 py-2.5 sm:px-6 sm:py-3">
        <Link
          href="/"
          className="flex min-w-0 shrink items-center gap-2.5 text-[var(--ink-primary)] no-underline"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-192.png"
            alt=""
            className="h-9 w-9 shrink-0 rounded-xl shadow-xs sm:h-10 sm:w-10"
          />
          <div className="min-w-0 leading-tight">
            <span className="font-display block truncate text-base font-bold tracking-tight sm:text-xl">
              {locale === "bn" ? SITE_NAME_BN : SITE_NAME_EN}
            </span>
            <span className="text-muted block truncate text-[10px] font-medium sm:text-[11px]">
              {locale === "bn"
                ? "পার্বত্য চট্টগ্রাম ফ্যাক্ট-চেক ও ডিজিটাল আর্কাইভ"
                : "Chittagong Hill Tracts Fact-Check Desk"}
            </span>
          </div>
        </Link>

        {/* Desktop Search Pill */}
        <form
          onSubmit={handleSearch}
          role="search"
          aria-label={locale === "bn" ? "দাবি অনুসন্ধান" : "Global claim search"}
          className="hidden max-w-sm flex-1 items-center lg:flex"
        >
          <label htmlFor="header-search-input" className="sr-only">
            {t(UI_STRINGS.nav.searchPlaceholder, locale)}
          </label>
          <div className="relative w-full">
            <Search
              className="text-muted pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="header-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(UI_STRINGS.nav.searchPlaceholder, locale)}
              className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-1.5 pr-4 pl-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]"
            />
          </div>
        </form>

        {/* Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-expanded={searchOpen}
            aria-label={locale === "bn" ? "অনুসন্ধান" : "Toggle search"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] lg:hidden"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={toggleLocale}
            aria-label={locale === "bn" ? "Switch language to English" : "বাংলা ভাষায় পরিবর্তন করুন"}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs font-bold text-[var(--ink-primary)] transition hover:border-[var(--brand-primary)]"
          >
            <span className={locale === "bn" ? "brand-text underline underline-offset-4" : "text-muted"}>
              বাং
            </span>
            <span className="text-muted" aria-hidden="true">/</span>
            <span className={locale === "en" ? "brand-text underline underline-offset-4" : "text-muted"}>
              EN
            </span>
          </button>

          <ThemeToggle />

          <Link
            href="/admin"
            className="hidden h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 text-xs font-bold text-[var(--ink-primary)] transition hover:border-[var(--brand-primary)] sm:inline-flex"
          >
            <ShieldCheck className="brand-text h-3.5 w-3.5" aria-hidden="true" />
            <span>{t(UI_STRINGS.nav.admin, locale)}</span>
          </Link>
        </div>
      </div>

      {/* Expandable Compact Mobile Search Strip */}
      {searchOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 lg:hidden">
          <form onSubmit={handleSearch} role="search" className="relative">
            <label htmlFor="mobile-search-input" className="sr-only">
              {t(UI_STRINGS.nav.searchPlaceholder, locale)}
            </label>
            <Search
              className="text-muted pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="mobile-search-input"
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(UI_STRINGS.nav.searchPlaceholder, locale)}
              className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2 pr-4 pl-10 text-sm"
            />
          </form>
        </div>
      )}

      {/* Desktop Primary Nav Bar */}
      <nav
        aria-label="Primary"
        className="hidden border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/65 md:block"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6">
          <ul className="scrollbar-none flex items-center gap-1 overflow-x-auto py-1.5">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                      active
                        ? "bg-[#0f4c5c] text-white shadow-xs"
                        : "text-[var(--ink-primary)] hover:bg-[var(--bg-card)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            href="/diy"
            className={`hidden whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold transition lg:inline-block ${
              pathname.startsWith("/diy")
                ? "brand-text bg-[#0f4c5c]/10"
                : "text-muted hover:text-[var(--ink-primary)] hover:underline"
            }`}
          >
            {t(UI_STRINGS.nav.diy, locale)}
          </Link>
        </div>
      </nav>
    </header>
  );
}
