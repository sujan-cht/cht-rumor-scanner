"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Flame, Home, ShieldPlus } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

/**
 * Fixed 4-Tab Mobile Bottom Navigation Bar matching Board 1 (Screen 01–04):
 * 1. হোম (Home)
 * 2. ট্রেন্ডিং (Trending Alerts)
 * 3. রিপোর্ট (Submit Rumor — highlighted Deep Teal rounded pill button)
 * 4. সোর্স (Sources & Literacy)
 *
 * Strictly NO Search tab and NO overlapping floating action buttons (FABs).
 */
export function MobileBottomNav() {
  const pathname = usePathname();
  const { locale } = useLanguage();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <nav
      aria-label={locale === "bn" ? "মোবাইল নেভিগেশন" : "Mobile bottom navigation"}
      className="no-print safe-pb fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-card)]/96 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 items-center gap-1 px-2 py-1.5">
        <Link
          href="/"
          aria-current={isActive("/") ? "page" : undefined}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold transition active:scale-95 ${
            isActive("/") ? "brand-text" : "text-muted"
          }`}
        >
          <Home className="h-5 w-5" strokeWidth={isActive("/") ? 2.4 : 1.9} aria-hidden="true" />
          <span>{locale === "bn" ? "হোম" : "Home"}</span>
        </Link>

        <Link
          href="/trending"
          aria-current={isActive("/trending") ? "page" : undefined}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold transition active:scale-95 ${
            isActive("/trending") ? "brand-text" : "text-muted"
          }`}
        >
          <Flame
            className="h-5 w-5"
            strokeWidth={isActive("/trending") ? 2.4 : 1.9}
            aria-hidden="true"
          />
          <span>{locale === "bn" ? "ট্রেন্ডিং" : "Trending"}</span>
        </Link>

        <Link
          href="/submit"
          aria-current={isActive("/submit") ? "page" : undefined}
          className="flex min-h-[48px] flex-col items-center justify-center rounded-xl bg-[#0F4C5C] px-2 py-1.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#0c3e4c] active:scale-95"
        >
          <ShieldPlus className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
          <span className="mt-0.5">{locale === "bn" ? "রিপোর্ট" : "Report"}</span>
        </Link>

        <Link
          href="/sources"
          aria-current={isActive("/sources") || isActive("/literacy") ? "page" : undefined}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold transition active:scale-95 ${
            isActive("/sources") || isActive("/literacy") ? "brand-text" : "text-muted"
          }`}
        >
          <BookOpen
            className="h-5 w-5"
            strokeWidth={isActive("/sources") || isActive("/literacy") ? 2.4 : 1.9}
            aria-hidden="true"
          />
          <span>{locale === "bn" ? "সোর্স" : "Sources"}</span>
        </Link>
      </div>
    </nav>
  );
}
