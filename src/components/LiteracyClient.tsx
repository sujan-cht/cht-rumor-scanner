"use client";

import Link from "next/link";
import {
  AlertTriangle,
  BookOpenCheck,
  CalendarClock,
  ExternalLink,
  Image as ImageIcon,
  Microscope,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { HandbookClient } from "./HandbookClient";
import { useLanguage } from "./LanguageProvider";

export function LiteracyClient() {
  const { locale } = useLanguage();

  const disorders = [
    {
      titleBn: "মিসইনফরমেশন (Misinformation)",
      titleEn: "Misinformation",
      tagBn: "অনিচ্ছাকৃত ভুল",
      tagEn: "Unintentional",
      badgeClass:
        "border-[#FCD34D] bg-[#FFFBEB] text-[#B45309] dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300",
      descBn:
        "ভুল তথ্য যখন ক্ষতির উদ্দেশ্য ছাড়াই বিভ্রান্তি বা আতঙ্কের বশে শেয়ার করা হয়। যেমন পুরোনো ঘটনার ছবি নতুন ভেবে ফেসবুকে প্রচার করা।",
      descEn:
        "False or inaccurate information shared without malicious intent, such as reposting an old photo believing it is current.",
      icon: AlertTriangle,
    },
    {
      titleBn: "ডিসইনফরমেশন (Disinformation)",
      titleEn: "Disinformation",
      tagBn: "ইচ্ছাকৃত অপপ্রচার",
      tagEn: "Intentional False",
      badgeClass:
        "border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300",
      descBn:
        "জনমত প্রভাবিত করা বা বিদ্বেষ ছড়ানোর উদ্দেশ্যে পরিকল্পিতভাবে তৈরি ভুয়া খবর, এআই ভিডিও বা নকল ফটোকার্ড।",
      descEn:
        "Fabricated news, AI-generated clips, or fake photocards deliberately engineered to deceive or incite hostility.",
      icon: ShieldAlert,
    },
    {
      titleBn: "ম্যালইনফরমেশন (Malinformation)",
      titleEn: "Malinformation",
      tagBn: "ক্ষতিকর প্রেক্ষাপটহীন তথ্য",
      tagEn: "Weaponized Truth",
      badgeClass:
        "border-[#C4B5FD] bg-[#F5F3FF] text-[#6D28D9] dark:border-violet-800/60 dark:bg-violet-950/40 dark:text-violet-300",
      descBn:
        "বাস্তব তথ্য বা ব্যক্তিগত ছবি/ভিডিও যখন ভিন্ন প্রেক্ষাপটে প্রকাশ করে কোনো ব্যক্তি বা জনগোষ্ঠীর নিরাপত্তা ও মর্যাদা ক্ষুণ্ন করা হয়।",
      descEn:
        "Genuine facts, private data, or real clips taken out of context to harass, intimidate, or endanger individuals or communities.",
      icon: BookOpenCheck,
    },
  ];

  const fourSteps = [
    {
      step: locale === "bn" ? "ধাপ ০১" : "Step 01",
      icon: CalendarClock,
      titleBn: "আপলোডের তারিখ ও মূল উৎস পরীক্ষা করুন",
      titleEn: "Check Upload Date & Original Source",
      descBn:
        "পোস্টটি কোন পেজ বা অ্যাকাউন্ট থেকে প্রথম এসেছে এবং ভিডিও/ছবিটি আজকের নাকি কয়েক বছর আগের তা যাচাই করুন।",
      descEn:
        "Verify the earliest uploader and confirm whether the footage matches the claimed date or is recycled.",
    },
    {
      step: locale === "bn" ? "ধাপ ০২" : "Step 02",
      icon: ImageIcon,
      titleBn: "রিভার্স ইমেজ সার্চ চালান",
      titleEn: "Run Reverse Image Search",
      descBn:
        "ছবি বা ভিডিওর স্ক্রিনশট Google Lens, Yandex বা TinEye-তে দিয়ে দেখুন এটি আগে অন্য কোনো দেশ বা ঘটনায় ব্যবহৃত হয়েছিল কি না।",
      descEn:
        "Upload stills or keyframes to Google Lens, Yandex, or TinEye to locate earlier appearances across the web.",
      linkHref: "https://lens.google.com",
      linkLabel: "Google Lens",
    },
    {
      step: locale === "bn" ? "ধাপ ০৩" : "Step 03",
      icon: ShieldCheck,
      titleBn: "স্থানীয় অফিসিয়াল বিবৃতি মিলিয়ে নিন",
      titleEn: "Verify Official Local Notices",
      descBn:
        "জেলা প্রশাসন, পুলিশ, সেনাবাহিনী বা সংবাদমাধ্যমের ভেরিফায়েড পেজে একই বিজ্ঞপ্তি বা ফটোকার্ড আছে কি না তা সরাসরি দেখুন।",
      descEn:
        "Cross-check alleged notices or photocards against verified government, police, or newsroom official channels.",
    },
    {
      step: locale === "bn" ? "ধাপ ০৪" : "Step 04",
      icon: Sparkles,
      titleBn: "এআই ওয়াটারমার্ক ও বিকৃতি শনাক্ত করুন",
      titleEn: "Spot AI Edits & Watermarks",
      descBn:
        "ভিডিওর কোণে Veo/SynthID ওয়াটারমার্ক, অস্বাভাবিক মুখভঙ্গি, হাতের আঙুল বা বানান/লোগোর অসামঞ্জস্য সতর্কভাবে পরীক্ষা করুন।",
      descEn:
        "Look for generative AI watermarks (Veo/SynthID), unnatural blinking, distorted hands, or mismatched logos and fonts.",
      internalHref: "/scanner",
      internalLabel: locale === "bn" ? "ফরেনসিক ল্যাব খুলুন" : "Open Forensic Lab",
    },
  ];

  return (
    <div className="mx-auto max-w-[1080px] space-y-8 px-3.5 py-6 sm:px-6 sm:py-8">
      <header>
        <h1 className="text-2xl font-bold text-[var(--ink-primary)] sm:text-[28px]">
          {locale === "bn"
            ? "মিডিয়া লিটারেসি ও তথ্য-যাচাই নির্দেশিকা"
            : "Media Literacy & Verification Guide"}
        </h1>
        <p className="text-muted mt-1 max-w-2xl text-[13.5px] sm:text-sm">
          {locale === "bn"
            ? "শেয়ার করার আগে মাত্র ২ মিনিটে নিজেই অপতথ্য শনাক্ত করার ব্যবহারিক কৌশল ও আন্তর্জাতিক ফ্যাক্ট-চেকিং হ্যান্ডবুক।"
            : "Practical Bengali guide to distinguish information disorders and self-verify viral claims before sharing."}
        </p>
      </header>

      {/* Misinformation vs Disinformation vs Malinformation */}
      <section>
        <h2 className="mb-3 text-base font-bold text-[var(--ink-primary)] sm:text-lg">
          {locale === "bn"
            ? "মিসইনফরমেশন, ডিসইনফরমেশন ও ম্যালইনফরমেশনের পার্থক্য"
            : "Misinformation vs. Disinformation vs. Malinformation"}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {disorders.map((d) => {
            const Icon = d.icon;
            return (
              <article key={d.titleEn} className="app-card rounded-2xl p-5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${d.badgeClass}`}
                  >
                    {locale === "bn" ? d.tagBn : d.tagEn}
                  </span>
                  <Icon className="text-muted h-4 w-4 shrink-0" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-[16px] font-bold text-[var(--ink-primary)]">
                  {locale === "bn" ? d.titleBn : d.titleEn}
                </h3>
                <p className="text-muted mt-2 text-[13.5px] leading-relaxed">
                  {locale === "bn" ? d.descBn : d.descEn}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4-Step Self-Verification Checklist */}
      <section className="app-card rounded-2xl p-5 sm:p-6">
        <h2 className="mb-4 text-base font-bold text-[var(--ink-primary)] sm:text-lg">
          {locale === "bn"
            ? "৪-ধাপের নিজে যাচাই করুন চেকলিস্ট"
            : "4-Step Self-Verification Checklist"}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {fourSteps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.step} className="surface-subtle rounded-2xl p-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F4C5C] text-white dark:bg-[#38BDF8] dark:text-[#0B1120]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <span className="brand-text block text-[11px] font-extrabold uppercase tracking-wider">
                      {s.step}
                    </span>
                    <h3 className="text-[14.5px] font-bold text-[var(--ink-primary)]">
                      {locale === "bn" ? s.titleBn : s.titleEn}
                    </h3>
                  </div>
                </div>
                <p className="text-muted mt-2.5 text-[13px] leading-relaxed">
                  {locale === "bn" ? s.descBn : s.descEn}
                </p>
                {s.linkHref && (
                  <a
                    href={s.linkHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="brand-text mt-2.5 inline-flex items-center gap-1 text-xs font-bold hover:underline"
                  >
                    <span>{s.linkLabel}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
                {s.internalHref && (
                  <Link
                    href={s.internalHref}
                    className="brand-text mt-2.5 inline-flex items-center gap-1 text-xs font-bold hover:underline"
                  >
                    <Microscope className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{s.internalLabel}</span>
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Full Interactive Fact-Checking Handbook (reuses existing deep module) */}
      <section className="space-y-3 border-t border-[var(--border-subtle)] pt-6">
        <h2 className="text-base font-bold text-[var(--ink-primary)] sm:text-lg">
          {locale === "bn"
            ? "বিস্তারিত ফ্যাক্ট-চেকিং হ্যান্ডবুক ও SIFT চেকলিস্ট"
            : "Extended Fact-Checking Handbook & SIFT Checklist"}
        </h2>
        <HandbookClient />
      </section>
    </div>
  );
}
