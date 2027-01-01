"use client";

import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import { useLanguage } from "./LanguageProvider";
import { SITE_NAME_BN, SITE_NAME_EN } from "@/lib/i18n";

export function SiteFooter() {
  const { locale } = useLanguage();

  return (
    <footer className="no-print mt-12 border-t border-[var(--border-subtle)] bg-[var(--bg-card)]">
      <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="space-y-2.5 md:col-span-5">
            <div className="flex items-center gap-2.5">
              <BrandLogo className="h-8 w-8 shrink-0" />
              <div className="leading-tight">
                <p className="text-base font-bold">
                  {locale === "bn" ? SITE_NAME_BN : SITE_NAME_EN}
                </p>
                <p className="text-muted text-[10px] font-bold uppercase tracking-[0.14em]">
                  {locale === "bn" ? "সম্পাদকীয় ডেস্ক" : "EDITORIAL DESK"}
                </p>
              </div>
            </div>
            <p className="text-muted max-w-md text-xs leading-relaxed sm:text-[13px]">
              {locale === "bn"
                ? "পার্বত্য চট্টগ্রামের আদিবাসী, জুম্ম ও পাহাড়ি জনগোষ্ঠী-কেন্দ্রিক অপতথ্য, ভুয়া ফটোকার্ড ও বিদ্বেষমূলক গুজব যাচাইয়ে নিরপেক্ষ সম্পাদকীয় প্ল্যাটফর্ম। প্রতিটি প্রতিবেদন মূল সূত্রের লিংক ও মানবিক যাচাইয়ের ভিত্তিতে প্রকাশিত।"
                : "An independent editorial hub verifying rumors, manipulated media, and disinformation targeting indigenous communities in Rangamati, Khagrachhari, and Bandarban."}
            </p>
          </div>

          <div className="space-y-2 md:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
              {locale === "bn" ? "নেভিগেশন" : "Sections"}
            </h3>
            <ul className="text-muted space-y-1.5 text-xs sm:text-[13px]">
              <li><Link href="/" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "হোম ফিড" : "Home Feed"}</Link></li>
              <li><Link href="/trending" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "ট্রেন্ডিং অ্যালার্ট" : "Trending Alerts"}</Link></li>
              <li><Link href="/submit" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "গুজব রিপোর্ট করুন" : "Submit a Rumor"}</Link></li>
              <li><Link href="/sources" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "সোর্স ও পরিসংখ্যান" : "Sources & Insights"}</Link></li>
              <li><Link href="/literacy" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "মিডিয়া লিটারেসি" : "Media Literacy"}</Link></li>
            </ul>
          </div>

          <div className="space-y-2 md:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
              {locale === "bn" ? "গবেষণা টুলস" : "Research Desk"}
            </h3>
            <ul className="text-muted space-y-1.5 text-xs sm:text-[13px]">
              <li><Link href="/scanner" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "ফরেনসিক স্ক্যানার ল্যাব" : "Forensic Scanner Lab"}</Link></li>
              <li><Link href="/fact-files" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "চলমান ফ্যাক্ট ফাইল" : "Living Fact Files"}</Link></li>
              <li><Link href="/i-unit" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "আই-ইউনিট তদন্ত" : "i-Unit Reports"}</Link></li>
              <li><Link href="/archive" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "আর্কাইভ ও এক্সপোর্ট" : "Archive & Export"}</Link></li>
              <li><Link href="/analytics" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "পরিসংখ্যান" : "Analytics"}</Link></li>
            </ul>
          </div>

          <div className="space-y-2 md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
              {locale === "bn" ? "স্বচ্ছতা ও নীতিমালা" : "Transparency"}
            </h3>
            <ul className="text-muted space-y-1.5 text-xs sm:text-[13px]">
              <li><Link href="/transparency/methodology" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "যাচাই পদ্ধতি" : "Methodology"}</Link></li>
              <li><Link href="/transparency/verdicts" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "রায়ের সংজ্ঞা" : "Verdict Definitions"}</Link></li>
              <li><Link href="/transparency/neutrality" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "নিরপেক্ষতা নীতি" : "Neutrality Policy"}</Link></li>
              <li><Link href="/transparency/privacy" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "গোপনীয়তা ও নিরাপত্তা" : "Privacy & Safety"}</Link></li>
              <li><Link href="/admin" className="hover:text-[var(--brand-primary)] hover:underline">{locale === "bn" ? "সম্পাদকীয় অ্যাডমিন" : "Admin Desk"}</Link></li>
            </ul>
          </div>
        </div>

        <div className="text-muted mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 text-xs">
          <span>
            © 2027 {locale === "bn" ? SITE_NAME_BN : SITE_NAME_EN} —{" "}
            {locale === "bn" ? "যাচাই ছাড়া শেয়ার করবেন না।" : "Verify before you share."}
          </span>
          <span>
            {locale === "bn"
              ? "সূত্র ক্রেডিট: Rumor Scanner • Dismislab • FactWatch"
              : "Source Credits: Rumor Scanner • Dismislab • FactWatch"}
          </span>
        </div>
      </div>
    </footer>
  );
}
