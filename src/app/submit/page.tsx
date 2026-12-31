import { ShieldCheck } from "lucide-react";
import { TipLineForm } from "@/components/TipLineForm";
import { getServerLocale } from "@/lib/i18n-server";

export default async function SubmitTipPage() {
  const locale = await getServerLocale();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <header className="mb-8 border-b border-[var(--border-subtle)] pb-5">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded bg-[#0f4c5c] px-2.5 py-0.5 text-xs font-bold uppercase text-white">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {locale === "bn" ? "জনগণের টিপ-লাইন" : "Public Rumor Tip-Line"}
        </div>
        <h1 className="font-display text-3xl font-bold">
          {locale === "bn" ? "সন্দেহভাজন দাবি বা গুজব জানান" : "Submit a Claim for Verification"}
        </h1>
        <p className="text-muted mt-1.5 text-sm leading-relaxed sm:text-base">
          {locale === "bn"
            ? "পার্বত্য চট্টগ্রাম সংক্রান্ত কোনো সন্দেহজনক ফটোকার্ড, ভিডিও, সংবাদ বা পোস্ট যাচাইয়ের জন্য সরাসরি আমাদের সম্পাদকীয় কিউতে পাঠান।"
            : "Send suspect photocards, recycled clips, news links, or viral claims directly into the CHT Rumor Scanner Editor Triage Queue."}
        </p>
      </header>
      <TipLineForm />
    </div>
  );
}
