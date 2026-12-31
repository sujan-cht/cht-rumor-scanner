import Link from "next/link";
import { desc } from "drizzle-orm";
import { BookOpen, Microscope } from "lucide-react";
import { db, schema } from "@/db";
import { getDistrictLabel } from "@/lib/constants";
import { formatBilingualDate } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function IUnitPage() {
  const locale = await getServerLocale();
  const reports = await db
    .select()
    .from(schema.investigations)
    .orderBy(desc(schema.investigations.publishedAt));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-10 border-b border-[var(--border-subtle)] pb-6">
        <div className="mb-3 inline-flex items-center gap-2 rounded bg-[#0f4c5c] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
          <Microscope className="h-4 w-4" aria-hidden="true" />
          {locale === "bn" ? "আই-ইউনিট ও গবেষণা ডেস্ক" : "i-Unit & Research Desk"}
        </div>
        <h1 className="font-display text-3xl font-bold sm:text-4xl">
          {locale === "bn"
            ? "ডিজিটাল তদন্ত ও সমন্বিত অপপ্রচার বিশ্লেষণ"
            : "Digital Investigations & Coordinated Disinformation Research"}
        </h1>
        <p className="text-muted mt-2 max-w-3xl text-sm leading-relaxed sm:text-base">
          {locale === "bn"
            ? "ভুয়া ফটোকার্ড টেমপ্লেট, ছদ্মবেশী ডোমেইন, বিদ্বেষমূলক বক্তব্যের ঢেউ ও আন্তঃসীমান্ত পুনর্ব্যবহৃত ভিডিও নিয়ে দীর্ঘমেয়াদি তদন্তমূলক প্রতিবেদন।"
            : "Long-form open-source investigations mapping fake photocard templates, lookalike portals, hate-speech waves, and cross-border recycled media."}
        </p>
      </header>

      <div className="space-y-10">
        {reports.map((report) => {
          const body = locale === "bn" ? report.bodyBn : report.bodyEn;
          const paragraphs = body.split("\n\n").filter(Boolean);

          return (
            <article key={report.id} className="surface-card overflow-hidden rounded-xl">
              {report.coverImageUrl && (
                <img
                  src={report.coverImageUrl}
                  alt={locale === "bn" ? report.titleBn : report.titleEn}
                  className="h-56 w-full object-cover sm:h-72"
                />
              )}
              <div className="p-6 sm:p-8">
                <div className="text-muted mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 uppercase">
                    {report.category === "i_unit" ? "i-Unit" : "Research"}
                  </span>
                  <span>{getDistrictLabel(report.district, locale)}</span>
                  <span>• {formatBilingualDate(report.publishedAt, locale)}</span>
                  <span>
                    • {report.readingMinutes} {locale === "bn" ? "মিনিট পাঠ" : "min read"}
                  </span>
                  {report.isDemoTemplate && (
                    <span className="rounded border border-amber-600/40 bg-amber-500/10 px-2 py-0.5 text-amber-800 dark:text-amber-300">
                      [DEMO TEMPLATE]
                    </span>
                  )}
                </div>

                <h2 className="font-display text-2xl font-bold leading-snug sm:text-3xl">
                  {locale === "bn" ? report.titleBn : report.titleEn}
                </h2>
                <p className="text-muted mt-2 text-sm leading-relaxed sm:text-base">
                  {locale === "bn" ? report.summaryBn : report.summaryEn}
                </p>

                <div className="mt-6 space-y-4 border-t border-[var(--border-subtle)] pt-6 text-sm leading-relaxed sm:text-base">
                  {paragraphs.map((block, idx) => {
                    if (block.startsWith("## ")) {
                      return (
                        <h3 key={idx} className="font-display pt-2 text-xl font-bold">
                          {block.slice(3)}
                        </h3>
                      );
                    }
                    return (
                      <p key={idx} className="whitespace-pre-line">
                        {block.replace(/\*\*/g, "")}
                      </p>
                    );
                  })}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
                  <span className="text-muted font-semibold">{report.authorName}</span>
                  <Link href="/scanner" className="brand-text inline-flex items-center gap-1 font-bold hover:underline">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    {locale === "bn" ? "স্ক্যানার ল্যাবে নিজে যাচাই করুন" : "Reproduce checks in Scanner Lab"}
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
