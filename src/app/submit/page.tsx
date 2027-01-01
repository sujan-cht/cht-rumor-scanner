import { TipLineForm } from "@/components/TipLineForm";
import { listFactChecks } from "@/lib/firestore-data";
import { getServerLocale } from "@/lib/i18n-server";
import { normalizeRecordsToEditorial } from "@/services/factCheckService";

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
    q?: string;
    source?: string;
  }>;
}) {
  const [locale, sp, records] = await Promise.all([
    getServerLocale(),
    searchParams,
    listFactChecks({ includeDrafts: false }),
  ]);

  const initialUrl = sp.shared_url || sp.url || "";
  const initialClaim = [sp.shared_title, sp.shared_text, sp.text, sp.q]
    .filter(Boolean)
    .join(" — ")
    .trim();
  const sourceType =
    sp.shared_url || sp.shared_text || sp.shared_title
      ? "pwa_share"
      : sp.source === "bookmarklet"
      ? "bookmarklet"
      : "public_tip";

  const existingFactChecks = normalizeRecordsToEditorial(records);

  return (
    <div className="mx-auto max-w-[740px] px-3.5 py-6 sm:px-6 sm:py-8">
      <header className="mb-5">
        <h1 className="text-2xl font-bold text-[var(--ink-primary)] sm:text-[28px]">
          {locale === "bn" ? "গুজব রিপোর্ট করুন" : "Submit Report"}
        </h1>
        <p className="text-muted mt-1 text-[13.5px] sm:text-sm">
          {locale === "bn"
            ? "পার্বত্য চট্টগ্রাম সংক্রান্ত অযাচাইকৃত পোস্ট, ছবি, ভিডিও বা বিদ্বেষমূলক দাবি সম্পূর্ণ গোপনে পাঠান।"
            : "Report an unverified claim, fake graphic, video, or hate-speech post anonymously."}
        </p>
      </header>
      <TipLineForm
        initialClaim={initialClaim}
        initialUrl={initialUrl}
        sourceType={sourceType}
        existingFactChecks={existingFactChecks}
      />
    </div>
  );
}
