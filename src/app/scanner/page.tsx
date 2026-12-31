import { FlaskConical } from "lucide-react";
import { ScannerLabClient } from "@/components/scanner/ScannerLabClient";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function ScannerPage() {
  const locale = await getServerLocale();
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-8 border-b border-[var(--border-subtle)] pb-5">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded bg-[#0f4c5c] px-2.5 py-0.5 text-xs font-bold uppercase text-white">
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          {locale === "bn" ? "স্ক্যানার ল্যাব" : "Scanner Lab"}
        </div>
        <h1 className="font-display text-3xl font-bold sm:text-4xl">
          {locale === "bn"
            ? "বাস্তব গুজব-পর্যবেক্ষণ ও ফরেনসিক যাচাই ল্যাব"
            : "Live Rumor Monitoring & Forensic Verification Lab"}
        </h1>
        <p className="text-muted mt-1.5 max-w-3xl text-sm leading-relaxed sm:text-base">
          {locale === "bn"
            ? "Tab A–D কোনো এপিআই কি ছাড়াই সম্পূর্ণ কার্যকর। ভুয়া প্রোগ্রেস বার বা কাল্পনিক এআই স্ক্যান নয় — প্রতিটি টুল প্রকৃত ব্রাউজার API, লাইব্রেরি ও লাইভ এন্ডপয়েন্ট ব্যবহার করে।"
            : "Tabs A–D operate completely without API keys using real libraries, Web Crypto/Canvas APIs, RSS/GDELT feeds, and SSRF-safe server lookups. Zero simulated detectors."}
        </p>
      </header>
      <ScannerLabClient />
    </div>
  );
}
