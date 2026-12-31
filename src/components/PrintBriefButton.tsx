"use client";

import { Printer } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { UI_STRINGS, t } from "@/lib/i18n";

export function PrintBriefButton() {
  const { locale } = useLanguage();
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--brand-primary)]"
    >
      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{t(UI_STRINGS.entry.printBrief, locale)}</span>
    </button>
  );
}
