import { BarChart3 } from "lucide-react";
import { StatsCharts } from "@/components/StatsCharts";
import { getDistrictLabel, getMediaTypeLabel, getVerdictMeta } from "@/lib/constants";
import {
  listEvidenceItems,
  listFactChecks,
  listFactFiles,
  listFeedHits,
} from "@/lib/firestore-data";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const locale = await getServerLocale();
  const [published, factFiles, evidence, hits] = await Promise.all([
    listFactChecks({ includeDrafts: false }),
    listFactFiles(true),
    listEvidenceItems(),
    listFeedHits(500),
  ]);

  const byVerdict: Record<string, number> = {};
  const byDistrict: Record<string, number> = {};
  const byPlatform: Record<string, number> = {};
  const byMediaType: Record<string, number> = {};

  for (const row of published) {
    byVerdict[row.verdict] = (byVerdict[row.verdict] ?? 0) + 1;
    byDistrict[row.district] = (byDistrict[row.district] ?? 0) + 1;
    byMediaType[row.mediaType] = (byMediaType[row.mediaType] ?? 0) + 1;
    try {
      const plats = JSON.parse(row.platformsJson || "[]") as string[];
      for (const p of plats) byPlatform[p] = (byPlatform[p] ?? 0) + 1;
    } catch { /* ignore */ }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6">
      <header className="border-b border-[var(--border-subtle)] pb-5">
        <h1 className="font-display flex items-center gap-2.5 text-3xl font-bold">
          <BarChart3 className="brand-text h-7 w-7" aria-hidden="true" />
          {locale === "bn" ? "পরিসংখ্যান ও বিশ্লেষণ" : "Statistics & Disinformation Analytics"}
        </h1>
      </header>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="surface-card rounded-lg p-4"><p className="text-muted text-xs font-semibold">{locale === "bn" ? "প্রকাশিত ফ্যাক্ট-চেক" : "Published Fact-Checks"}</p><p className="font-display mt-1 text-3xl font-bold">{published.length}</p></div>
        <div className="surface-card rounded-lg p-4"><p className="text-muted text-xs font-semibold">{locale === "bn" ? "চলমান ফ্যাক্ট ফাইল" : "Living Fact Files"}</p><p className="font-display mt-1 text-3xl font-bold">{factFiles.length}</p></div>
        <div className="surface-card rounded-lg p-4"><p className="text-muted text-xs font-semibold">{locale === "bn" ? "হ্যাশকৃত প্রমাণ" : "Hashed Evidence Items"}</p><p className="font-display mt-1 text-3xl font-bold">{evidence.length}</p></div>
        <div className="surface-card rounded-lg p-4"><p className="text-muted text-xs font-semibold">{locale === "bn" ? "মনিটরকৃত ফিড হিট" : "Monitored Feed Hits"}</p><p className="font-display mt-1 text-3xl font-bold">{hits.length}</p></div>
      </div>
      <StatsCharts byVerdict={byVerdict} byPlatform={byPlatform} byDistrict={byDistrict} locale={locale} />
      <section className="grid gap-6 md:grid-cols-3">
        <div className="surface-card table-scroll rounded-lg p-4" tabIndex={0} role="region" aria-label="Verdict breakdown table">
          <table className="w-full text-left text-xs">
            <caption className="font-display mb-2 text-left text-sm font-bold">{locale === "bn" ? "রায় সারণি" : "Verdict Summary Table"}</caption>
            <thead><tr className="border-b border-[var(--border-subtle)]"><th scope="col" className="py-2 pr-2">{locale === "bn" ? "রায়" : "Verdict"}</th><th scope="col" className="py-2 text-right">{locale === "bn" ? "সংখ্যা" : "Count"}</th></tr></thead>
            <tbody>{Object.entries(byVerdict).map(([k, v]) => { const m = getVerdictMeta(k); return (<tr key={k} className="border-b border-[var(--border-subtle)]/50"><th scope="row" className="py-2 pr-2 font-medium">{locale === "bn" ? m.labelBn : m.labelEn}</th><td className="py-2 text-right font-mono">{v}</td></tr>); })}</tbody>
          </table>
        </div>
        <div className="surface-card table-scroll rounded-lg p-4" tabIndex={0} role="region" aria-label="District breakdown table">
          <table className="w-full text-left text-xs">
            <caption className="font-display mb-2 text-left text-sm font-bold">{locale === "bn" ? "জেলা সারণি" : "District Summary Table"}</caption>
            <thead><tr className="border-b border-[var(--border-subtle)]"><th scope="col" className="py-2 pr-2">{locale === "bn" ? "জেলা" : "District"}</th><th scope="col" className="py-2 text-right">{locale === "bn" ? "সংখ্যা" : "Count"}</th></tr></thead>
            <tbody>{Object.entries(byDistrict).map(([k, v]) => (<tr key={k} className="border-b border-[var(--border-subtle)]/50"><th scope="row" className="py-2 pr-2 font-medium">{getDistrictLabel(k, locale)}</th><td className="py-2 text-right font-mono">{v}</td></tr>))}</tbody>
          </table>
        </div>
        <div className="surface-card table-scroll rounded-lg p-4" tabIndex={0} role="region" aria-label="Media type breakdown table">
          <table className="w-full text-left text-xs">
            <caption className="font-display mb-2 text-left text-sm font-bold">{locale === "bn" ? "মিডিয়ার ধরন" : "Media Format Table"}</caption>
            <thead><tr className="border-b border-[var(--border-subtle)]"><th scope="col" className="py-2 pr-2">{locale === "bn" ? "ধরন" : "Format"}</th><th scope="col" className="py-2 text-right">{locale === "bn" ? "সংখ্যা" : "Count"}</th></tr></thead>
            <tbody>{Object.entries(byMediaType).map(([k, v]) => (<tr key={k} className="border-b border-[var(--border-subtle)]/50"><th scope="row" className="py-2 pr-2 font-medium">{getMediaTypeLabel(k, locale)}</th><td className="py-2 text-right font-mono">{v}</td></tr>))}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
