"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShieldCheck, X } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { ThemeToggle } from "./ThemeToggle";
import { SITE_NAME_BN, SITE_NAME_EN, UI_STRINGS, t } from "@/lib/i18n";

export function SiteHeader() {
  const { locale, toggleLocale } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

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
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur-sm">
      <a href="#main-content" className="skip-link">
        {t(UI_STRINGS.nav.skipToMain, locale)}
      </a>

      {/* Top Masthead Bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 text-[var(--ink-primary)] no-underline"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-[#0f4c5c] text-white">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="font-display block text-lg font-bold tracking-tight sm:text-xl">
              {locale === "bn" ? SITE_NAME_BN : SITE_NAME_EN}
            </span>
            <span className="text-muted block text-[11px] font-medium">
              {locale === "bn"
                ? "পার্বত্য চট্টগ্রাম ফ্যাক্ট-চেক ও ডিজিটাল আর্কাইভ"
                : "Chittagong Hill Tracts Fact-Check Desk"}
            </span>
          </div>
        </Link>

        {/* Desktop Search */}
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
              className="text-muted pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="header-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(UI_STRINGS.nav.searchPlaceholder, locale)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-1.5 pr-3 pl-9 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]"
            />
          </div>
        </form>

        {/* Controls */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={locale === "bn" ? "Switch language to English" : "বাংলা ভাষায় পরিবর্তন করুন"}
            className="inline-flex h-9 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs font-bold text-[var(--ink-primary)] transition hover:border-[var(--brand-primary)]"
          >
            <span className={locale === "bn" ? "brand-text underline underline-offset-4" : "text-muted"}>
              বাংলা
            </span>
            <span className="text-muted" aria-hidden="true">/</span>
            <span className={locale === "en" ? "brand-text underline underline-offset-4" : "text-muted"}>
              EN
            </span>
          </button>

          <ThemeToggle />

          <Link
            href="/admin"
            className="hidden h-9 items-center rounded-md border border-[var(--border-subtle)] px-3 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--brand-primary)] sm:inline-flex"
          >
            {t(UI_STRINGS.nav.admin, locale)}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={locale === "bn" ? "মেনু খুলুন" : "Toggle navigation menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border-subtle)] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Desktop Primary Nav Bar */}
      <nav
        aria-label="Primary"
        className="hidden border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 md:block"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6">
          <ul className="flex items-center gap-1 overflow-x-auto py-1">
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
                    className={`inline-flex whitespace-nowrap rounded px-3 py-1.5 text-sm font-semibold transition ${
                      active
                        ? "bg-[#0f4c5c] text-white"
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
            className="text-muted hidden whitespace-nowrap text-xs font-semibold hover:underline lg:inline-block"
          >
            {t(UI_STRINGS.nav.diy, locale)}
          </Link>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-4 md:hidden"
        >
          <form onSubmit={handleSearch} role="search" className="mb-3">
            <label htmlFor="mobile-search-input" className="sr-only">
              {t(UI_STRINGS.nav.searchPlaceholder, locale)}
            </label>
            <input
              id="mobile-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(UI_STRINGS.nav.searchPlaceholder, locale)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm"
            />
          </form>
          <nav aria-label="Mobile Primary">
            <ul className="grid grid-cols-2 gap-1.5">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm font-semibold hover:bg-[var(--bg-subtle)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/diy"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm font-semibold hover:bg-[var(--bg-subtle)]"
                >
                  {t(UI_STRINGS.nav.diy, locale)}
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm font-semibold hover:bg-[var(--bg-subtle)]"
                >
                  {t(UI_STRINGS.nav.admin, locale)}
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      )}
    </header>
  );
}
