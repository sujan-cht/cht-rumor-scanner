import { ShieldCheck, Share2 } from "lucide-react";
import { TipLineForm } from "@/components/TipLineForm";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function SubmitTipPage({
  searchParams,
}: {
  searchParams: Promise<{
    shared_title?: string;
    shared_text?: string;
    shared_url?: string;
    url?: string;
    text?: string;
    source?: string;
  }>;
}) {
  const locale = await getServerLocale();
  const sp = await searchParams;

  // Accept both PWA Share Target params and bookmarklet/quick-check params
  const initialUrl = sp.shared_url || sp.url || "";
  const initialClaim = [sp.shared_title, sp.shared_text, sp.text]
    .filter(Boolean)
    .join(" — ")
    .trim();
  const sourceType =
    sp.shared_url || sp.shared_text || sp.shared_title
      ? "pwa_share"
      : sp.source === "bookmarklet"
      ? "bookmarklet"
      : "public_tip";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-6 border-b border-[var(--border-subtle)] pb-5">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-[#0f4c5c] px-2.5 py-0.5 text-xs font-bold uppercase text-white">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {locale === "bn" ? "জনগণের টিপ-লাইন ও অটো-অ্যালার্ট" : "Public Tip-Line & Auto-Alert"}
        </div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">
          {locale === "bn" ? "সন্দেহভাজন দাবি বা বিদ্বেষমূলক পোস্ট জানান" : "Submit a Claim or Hate-Speech Report"}
        </h1>
        <p className="text-muted mt-1.5 text-sm leading-relaxed sm:text-base">
          {locale === "bn"
            ? "পার্বত্য চট্টগ্রাম সংক্রান্ত গুজব, ভুয়া ফটোকার্ড, ভিডিও বা আদিবাসী/জুম্ম/পাহাড়ি বিদ্বেষী অপপ্রচার পাঠান। উচ্চ ঝুঁকির রিপোর্ট তাৎক্ষণিকভাবে অ্যাডমিনের অ্যালার্ট ইনবক্সে চলে যাবে।"
            : "Report rumors, fake photocards, recycled clips, or anti-Indigenous hate speech. High-risk reports automatically trigger instant Admin Alert notifications."}
        </p>
        <p className="text-muted mt-3 flex items-center gap-2 rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2 text-xs">
          <Share2 className="brand-text h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {locale === "bn"
              ? "টিপ: মোবাইল অ্যাপ হিসেবে ইনস্টল করলে ফেসবুক, ইউটিউব বা হোয়াটসঅ্যাপ থেকে সরাসরি Share → CHT Scanner চাপলেই লিংকটি এখানে চলে আসবে।"
              : "Tip: After installing as a PWA app, use Share → CHT Scanner from Facebook, YouTube, or WhatsApp to pre-fill this form directly."}
          </span>
        </p>
      </header>
      <TipLineForm
        initialClaim={initialClaim}
        initialUrl={initialUrl}
        sourceType={sourceType}
      />
    </div>
  );
}
