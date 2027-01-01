/**
 * Modular Fact-Check Aggregator Service (`services/factCheckService.ts`).
 *
 * Isolates filtering, fuzzy pre-submit duplicate detection, and CHT disinformation
 * insights so real RSS/JSON API aggregator endpoints can be plugged in seamlessly
 * with zero UI changes.
 */

import { toEditorialFactCheck } from "@/lib/editorial-data";
import type { EditorialFactCheck, TacticKey } from "@/lib/editorial-types";
import type { FactCheckRecord } from "@/lib/types";

export interface EditorialFilters {
  q?: string;
  area?: string;
  verdict?: string;
  source?: string;
}

export function normalizeRecordsToEditorial(records: FactCheckRecord[]): EditorialFactCheck[] {
  return records.map((rec, idx) => toEditorialFactCheck(rec, idx));
}

export function filterEditorialFactChecks(
  items: EditorialFactCheck[],
  filters: EditorialFilters
): EditorialFactCheck[] {
  const q = (filters.q || "").trim().toLowerCase();
  const area = (filters.area || "all").toLowerCase();
  const verdict = (filters.verdict || "all").toUpperCase();
  const source = (filters.source || "all").toLowerCase();

  return items.filter((item) => {
    if (verdict !== "ALL" && item.verdictGroup !== verdict) return false;
    if (area !== "all") {
      const matchesDistrict = item.district.toLowerCase() === area;
      const matchesAreaTag = item.areaTags.includes(area as EditorialFactCheck["areaTags"][number]);
      if (!matchesDistrict && !matchesAreaTag) return false;
    }
    if (source !== "all") {
      if (!item.sourceOutlet.toLowerCase().includes(source)) return false;
    }
    if (q) {
      const haystack = [
        item.titleBn,
        item.titleEn,
        item.summaryBn,
        item.summaryEn,
        item.quickTruthBn,
        item.quickTruthEn,
        item.claimedTextBn,
        item.claimedTextEn,
        item.sourceOutlet,
        item.district,
        ...item.areaTags,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]+/gu, " ")
    .split(/\s+/)
    .filter((tok) => tok.length >= 3);
}

/**
 * Smart Pre-Submit Duplicate Detector: checks typed claim/URL text against
 * published fact-checks and returns up to 3 high-overlap matches instantly.
 */
export function findDuplicateFactChecks(
  items: EditorialFactCheck[],
  queryText: string,
  urlText?: string
): EditorialFactCheck[] {
  const combined = `${queryText} ${urlText || ""}`.trim();
  if (combined.length < 8) return [];

  const tokens = new Set(tokenize(combined));
  if (tokens.size < 2 && !urlText) return [];

  const cleanUrl = (urlText || "").trim().toLowerCase();

  const scored = items
    .map((item) => {
      if (cleanUrl && item.sourceUrl.toLowerCase().includes(cleanUrl)) {
        return { item, score: 100 };
      }
      const targetTokens = new Set(
        tokenize(`${item.titleBn} ${item.titleEn} ${item.summaryBn} ${item.summaryEn} ${item.claimedTextBn}`)
      );
      let overlap = 0;
      for (const tok of tokens) {
        if (targetTokens.has(tok)) overlap += 1;
      }
      const score = tokens.size > 0 ? (overlap / Math.min(tokens.size, 6)) * 100 : 0;
      return { item, score };
    })
    .filter((row) => row.score >= 34)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return scored.map((r) => r.item);
}

export function computeChtInsights(items: EditorialFactCheck[]): {
  byDistrict: Array<{ key: string; count: number }>;
  byTactic: Array<{ key: TacticKey; count: number }>;
  bySource: Array<{ name: string; count: number }>;
} {
  const distMap = new Map<string, number>();
  const tacticMap = new Map<TacticKey, number>();
  const sourceMap = new Map<string, number>();

  for (const item of items) {
    distMap.set(item.district, (distMap.get(item.district) ?? 0) + 1);
    tacticMap.set(item.tacticKey, (tacticMap.get(item.tacticKey) ?? 0) + 1);
    sourceMap.set(item.sourceOutlet, (sourceMap.get(item.sourceOutlet) ?? 0) + 1);
  }

  return {
    byDistrict: [...distMap.entries()]
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count),
    byTactic: [...tacticMap.entries()]
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count),
    bySource: [...sourceMap.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
  };
}

export async function fetchPublishedEditorialFactChecks(
  filters?: EditorialFilters
): Promise<EditorialFactCheck[]> {
  const res = await fetch("/api/fact-checks?limit=100", { cache: "no-store" });
  if (!res.ok) return [];
  const data = (await res.json()) as { items?: FactCheckRecord[] };
  const mapped = normalizeRecordsToEditorial(data.items || []);
  return filters ? filterEditorialFactChecks(mapped, filters) : mapped;
}
