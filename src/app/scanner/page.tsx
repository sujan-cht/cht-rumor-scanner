import { FlaskConical } from "lucide-react";
import { ScannerLabClient } from "@/components/scanner/ScannerLabClient";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function ScannerPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; url?: string }>;
}) {
  const locale = await getServerLocale();
  const sp = await searchParams;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-6 border-b border-[var(--border-subtle)] pb-5">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-[#0f4c5c] px-2.5 py-0.5 text-xs font-bold uppercase text-white">
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          {locale === "bn" ? "স্ক্যানার ল্যাব" : "Scanner Lab"}
        </div>
        <h1 className="font-display text-2xl font-bold sm:text-4xl">
          {locale === "bn"
            ? "গুজব-পর্যবেক্ষণ, বিদ্বেষ বিশ্লেষক ও ফরেনসিক ল্যাব"
            : "Live Rumor Monitoring, Hate-Speech Analyzer & Forensic Lab"}
        </h1>
        <p className="text-muted mt-1.5 max-w-3xl text-sm leading-relaxed sm:text-base">
          {locale === "bn"
            ? "Tab A–E কোনো এপিআই কি ছাড়াই সম্পূর্ণ কার্যকর। প্রকৃত ব্রাউজার API, হ্যান্ডবুক-ভিত্তিক বিশ্লেষক, লাইভ RSS/GDELT ও SSRF-সুরক্ষিত এন্ডপয়েন্ট ব্যবহার করে।"
            : "Tabs A–E operate completely without extra API keys using handbook heuristics, local Web Crypto/Canvas forensics, live RSS/GDELT feeds, and SSRF-safe server checks."}
        </p>
      </header>
      <ScannerLabClient
        initialTab={sp.tab || "analyze"}
        initialQuery={sp.q || ""}
        initialUrl={sp.url || ""}
      />
    </div>
  );
}
