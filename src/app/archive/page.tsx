import { Suspense } from "react";
import { Archive } from "lucide-react";
import { ArchiveClient } from "@/components/ArchiveClient";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function ArchivePage() {
  const locale = await getServerLocale();
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-8 border-b border-[var(--border-subtle)] pb-5">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded bg-[#0f4c5c] px-2.5 py-0.5 text-xs font-bold uppercase text-white">
          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
          {locale === "bn" ? "ডিজিটাল আর্কাইভ ও এক্সপোর্ট" : "Digital Archive & Export"}
        </div>
        <h1 className="font-display text-3xl font-bold sm:text-4xl">
          {locale === "bn" ? "অনুসন্ধানযোগ্য ফ্যাক্ট-চেক আর্কাইভ" : "Searchable Public Archive"}
        </h1>
        <p className="text-muted mt-1 text-sm sm:text-base">
          {locale === "bn"
            ? "জেলা, রায়, প্ল্যাটফর্ম ও তারিখ অনুযায়ী ফিল্টার করে CSV, JSON, অথবা ClaimReview JSON-LD বান্ডেল এক্সপোর্ট করুন।"
            : "Filter verified records by district, verdict, platform, media format, and date range, then export CSV, JSON, ClaimReview JSON-LD, or a printable Video Research Brief."}
        </p>
      </header>
      <Suspense fallback={<div className="surface-card rounded-xl p-8 text-sm">Loading archive...</div>}>
        <ArchiveClient />
      </Suspense>
    </div>
  );
}
