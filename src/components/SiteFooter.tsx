"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { SITE_NAME_BN, SITE_NAME_EN, UI_STRINGS, t } from "@/lib/i18n";

export function SiteFooter() {
  const { locale } = useLanguage();

  return (
    <footer className="mt-16 border-t border-[var(--border-subtle)] bg-[var(--bg-card)]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#0f4c5c] text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold">
              {locale === "bn" ? SITE_NAME_BN : SITE_NAME_EN}
            </span>
          </div>
          <p className="text-muted mt-3 max-w-xl text-sm leading-relaxed">
            {t(UI_STRINGS.footer.aboutTagline, locale)}
          </p>
        </div>

        <div>
          <h2 className="font-display text-sm font-bold uppercase tracking-wider">
            {t(UI_STRINGS.footer.transparency, locale)}
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/transparency/methodology" className="text-muted hover:text-[var(--ink-primary)] hover:underline">
                {t(UI_STRINGS.footer.methodology, locale)}
              </Link>
            </li>
            <li>
              <Link href="/transparency/verdicts" className="text-muted hover:text-[var(--ink-primary)] hover:underline">
                {t(UI_STRINGS.footer.verdicts, locale)}
              </Link>
            </li>
            <li>
              <Link href="/transparency/neutrality" className="text-muted hover:text-[var(--ink-primary)] hover:underline">
                {t(UI_STRINGS.footer.neutrality, locale)}
              </Link>
            </li>
            <li>
              <Link href="/transparency/corrections" className="text-muted hover:text-[var(--ink-primary)] hover:underline">
                {t(UI_STRINGS.footer.corrections, locale)}
              </Link>
            </li>
            <li>
              <Link href="/transparency/privacy" className="text-muted hover:text-[var(--ink-primary)] hover:underline">
                {t(UI_STRINGS.footer.privacy, locale)}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="font-display text-sm font-bold uppercase tracking-wider">
            {t(UI_STRINGS.footer.toolsDesk, locale)}
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/scanner" className="text-muted hover:text-[var(--ink-primary)] hover:underline">
                {t(UI_STRINGS.nav.scannerLab, locale)}
              </Link>
            </li>
            <li>
              <Link href="/diy" className="text-muted hover:text-[var(--ink-primary)] hover:underline">
                {t(UI_STRINGS.nav.diy, locale)}
              </Link>
            </li>
            <li>
              <Link href="/fact-files" className="text-muted hover:text-[var(--ink-primary)] hover:underline">
                {t(UI_STRINGS.nav.factFiles, locale)}
              </Link>
            </li>
            <li>
              <Link href="/i-unit" className="text-muted hover:text-[var(--ink-primary)] hover:underline">
                {t(UI_STRINGS.nav.iUnit, locale)}
              </Link>
            </li>
            <li>
              <Link href="/archive" className="text-muted hover:text-[var(--ink-primary)] hover:underline">
                {t(UI_STRINGS.nav.archive, locale)}
              </Link>
            </li>
            <li>
              <Link href="/submit" className="text-muted hover:text-[var(--ink-primary)] hover:underline">
                {t(UI_STRINGS.nav.submitTip, locale)}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 py-4">
        <div className="text-muted mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} {t(UI_STRINGS.footer.copyright, locale)}</p>
          <p>
            {locale === "bn"
              ? "কোনো এআই রায় স্বয়ংক্রিয়ভাবে প্রকাশিত হয় না — সর্বদা মানব সম্পাদক অনুমোদিত।"
              : "No AI verdicts are auto-published — human editorial review is mandatory."}
          </p>
        </div>
      </div>
    </footer>
  );
}
