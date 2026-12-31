import crypto from "node:crypto";
import { XMLParser } from "fast-xml-parser";
import { createAndDispatchAlert } from "./admin-alerts";
import { getAdminDb, hasAdminCredentials } from "./firebase-admin";
import { listFeedSources, listRiskKeywords } from "./firestore-data";
import { analyzeClaimContent, type AlertLevel, type DisorderType } from "./hate-disinfo-detector";
import { safeFetchText } from "./ssrf";
import { stripHtmlToText } from "./sanitize";
import {
  clusterNarratives,
  type NarrativeCluster,
} from "./text-similarity";

export interface ParsedFeedItem {
  title: string;
  url: string;
  publishedAt: string | null;
  snippet: string;
  sourceName: string;
  feedSourceId: string;
}

export interface EvaluatedFeedHit extends ParsedFeedItem {
  id: string;
  urlHash: string;
  matchedDistricts: string[];
  matchedKeywords: Array<{ term: string; category: string; severity: string }>;
  matchedTargets: string[];
  manipulationTactics: string[];
  riskScore: number;
  alertLevel: AlertLevel;
  disorderType: DisorderType;
  reasonsBn: string[];
  reasonsEn: string[];
  requiresAutoAlert: boolean;
  riskFlags: string[];
  clusterId?: string;
}

export interface FeedScanSourceReport {
  id: string;
  name: string;
  feedType: string;
  url: string;
  ok: boolean;
  itemCount: number;
  error?: string;
}

export interface FeedScanResult {
  scannedAt: string;
  sourceReports: FeedScanSourceReport[];
  hits: EvaluatedFeedHit[];
  clusters: NarrativeCluster[];
  persistedNewCount: number;
  autoAlertsCreated: number;
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  trimValues: true,
});

function extractTextField(val: unknown): string {
  if (!val) return "";
  if (typeof val === "string") return val;
  if (typeof val === "number") return String(val);
  if (typeof val === "object" && "#text" in (val as Record<string, unknown>)) {
    return String((val as Record<string, unknown>)["#text"] ?? "");
  }
  return "";
}

function asArray<T>(val: T | T[] | undefined | null): T[] {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

function safeIsoDate(raw: string): string | null {
  if (!raw) return null;
  const gdeltMatch = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/i.exec(raw.trim());
  if (gdeltMatch) {
    const iso = `${gdeltMatch[1]}-${gdeltMatch[2]}-${gdeltMatch[3]}T${gdeltMatch[4]}:${gdeltMatch[5]}:${gdeltMatch[6]}Z`;
    return Number.isNaN(Date.parse(iso)) ? null : iso;
  }
  const ts = Date.parse(raw);
  return Number.isNaN(ts) ? null : new Date(ts).toISOString();
}

export function parseRssOrAtom(
  xml: string,
  sourceName: string,
  feedSourceId: string,
  maxItems = 35
): ParsedFeedItem[] {
  const parsed = xmlParser.parse(xml) as Record<string, unknown>;
  const items: ParsedFeedItem[] = [];

  const rssChannel = (parsed?.rss as Record<string, unknown>)?.channel as Record<string, unknown> | undefined;
  const rdfRoot = parsed?.["rdf:RDF"] as Record<string, unknown> | undefined;
  const rssEntries = asArray(rssChannel?.item ?? rdfRoot?.item);

  for (const raw of rssEntries.slice(0, maxItems)) {
    const rec = raw as Record<string, unknown>;
    const title = stripHtmlToText(extractTextField(rec.title), 320);
    const link = stripHtmlToText(extractTextField(rec.link), 1000);
    if (!title || !link || !/^https?:\/\//i.test(link)) continue;
    const snippet = stripHtmlToText(
      extractTextField(rec.description) || extractTextField(rec["content:encoded"]),
      500
    );
    const pubDate = safeIsoDate(
      extractTextField(rec.pubDate) || extractTextField(rec["dc:date"])
    );
    items.push({ title, url: link, publishedAt: pubDate, snippet, sourceName, feedSourceId });
  }

  const atomFeed = parsed?.feed as Record<string, unknown> | undefined;
  const atomEntries = asArray(atomFeed?.entry);
  for (const raw of atomEntries.slice(0, maxItems)) {
    const rec = raw as Record<string, unknown>;
    const title = stripHtmlToText(extractTextField(rec.title), 320);
    let link = "";
    for (const l of asArray(rec.link)) {
      if (typeof l === "string") {
        link = l;
        break;
      }
      if (l && typeof l === "object") {
        const lObj = l as Record<string, unknown>;
        const href = String(lObj["@_href"] ?? "");
        const rel = String(lObj["@_rel"] ?? "alternate");
        if (href && (rel === "alternate" || !link)) link = href;
      }
    }
    if (!title || !link || !/^https?:\/\//i.test(link)) continue;
    const snippet = stripHtmlToText(
      extractTextField(rec.summary) || extractTextField(rec.content),
      500
    );
    const pubDate = safeIsoDate(
      extractTextField(rec.published) || extractTextField(rec.updated)
    );
    items.push({ title, url: link, publishedAt: pubDate, snippet, sourceName, feedSourceId });
  }

  return items;
}

export function parseGdeltJson(
  jsonText: string,
  sourceName: string,
  feedSourceId: string,
  maxItems = 35
): ParsedFeedItem[] {
  const trimmed = jsonText.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    throw new Error(
      trimmed.slice(0, 140) || "GDELT returned a non-JSON response (possible rate limit)."
    );
  }
  const data = JSON.parse(trimmed) as { articles?: Array<Record<string, unknown>> };
  const articles = Array.isArray(data.articles) ? data.articles : [];
  const items: ParsedFeedItem[] = [];
  for (const art of articles.slice(0, maxItems)) {
    const title = stripHtmlToText(String(art.title ?? ""), 320);
    const url = String(art.url ?? "").trim();
    if (!title || !url || !/^https?:\/\//i.test(url)) continue;
    const domain = String(art.domain ?? "").trim();
    const lang = String(art.language ?? "").trim();
    const sourceCountry = String(art.sourcecountry ?? "").trim();
    const snippet = stripHtmlToText(
      [domain, lang, sourceCountry].filter(Boolean).join(" • "),
      300
    );
    items.push({
      title,
      url,
      publishedAt: safeIsoDate(String(art.seendate ?? "")),
      snippet,
      sourceName: domain ? `${sourceName} (${domain})` : sourceName,
      feedSourceId,
    });
  }
  return items;
}

export async function runFeedScan(options: {
  customUrl?: string;
  persist?: boolean;
  sourceIds?: string[];
  maxPerSource?: number;
} = {}): Promise<FeedScanResult> {
  const { customUrl, persist = false, sourceIds, maxPerSource = 25 } = options;
  const scannedAt = new Date().toISOString();

  const [keywords, activeSources] = await Promise.all([
    listRiskKeywords(true),
    listFeedSources(true),
  ]);

  let sourcesToScan = activeSources;
  if (sourceIds && sourceIds.length > 0) {
    const idSet = new Set(sourceIds);
    sourcesToScan = sourcesToScan.filter((s) => idSet.has(s.id));
  }

  if (customUrl) {
    const isGdelt = /api\.gdeltproject\.org/i.test(customUrl);
    sourcesToScan = [
      {
        id: "custom-adhoc",
        name: "Custom User Feed",
        feedType: isGdelt ? "gdelt" : "rss",
        url: customUrl,
        language: "mixed",
        districtFocus: "all_cht",
        isActive: true,
        lastScannedAt: null,
        lastStatus: null,
        lastError: null,
        createdAt: scannedAt,
      },
    ];
  }

  const canPersist = Boolean(persist && hasAdminCredentials());
  const db = canPersist ? getAdminDb() : null;
  const sourceReports: FeedScanSourceReport[] = [];
  const allParsed: ParsedFeedItem[] = [];

  const scanPromises = sourcesToScan.map(async (source) => {
    try {
      const res = await safeFetchText(source.url, {
        timeoutMs: 9_000,
        maxBytes: 1.5 * 1024 * 1024,
        accept:
          source.feedType === "gdelt"
            ? "application/json,text/plain;q=0.9,*/*;q=0.8"
            : "application/rss+xml,application/atom+xml,application/xml,text/xml;q=0.9,*/*;q=0.8",
      });
      if (res.status >= 400) {
        throw new Error(`HTTP ${res.status}`);
      }
      const parsed =
        source.feedType === "gdelt"
          ? parseGdeltJson(res.body, source.name, source.id, maxPerSource)
          : parseRssOrAtom(res.body, source.name, source.id, maxPerSource);

      sourceReports.push({
        id: source.id,
        name: source.name,
        feedType: source.feedType,
        url: source.url,
        ok: true,
        itemCount: parsed.length,
      });

      if (db && source.id !== "custom-adhoc") {
        await db.collection("feed_sources").doc(source.id).set(
          { lastScannedAt: scannedAt, lastStatus: `ok (${parsed.length})`, lastError: null },
          { merge: true }
        );
      }

      return parsed;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to fetch feed";
      sourceReports.push({
        id: source.id,
        name: source.name,
        feedType: source.feedType,
        url: source.url,
        ok: false,
        itemCount: 0,
        error: message,
      });
      if (db && source.id !== "custom-adhoc") {
        await db.collection("feed_sources").doc(source.id).set(
          { lastScannedAt: scannedAt, lastStatus: "error", lastError: message.slice(0, 300) },
          { merge: true }
        );
      }
      return [];
    }
  });

  const batches = await Promise.all(scanPromises);
  for (const batch of batches) allParsed.push(...batch);

  const seenUrlHash = new Set<string>();
  const evaluated: EvaluatedFeedHit[] = [];

  for (const item of allParsed) {
    const urlHash = crypto.createHash("sha256").update(item.url.trim()).digest("hex").slice(0, 32);
    if (seenUrlHash.has(urlHash)) continue;
    seenUrlHash.add(urlHash);

    const combinedText = `${item.title} ${item.snippet}`;
    const analysis = analyzeClaimContent(combinedText, {
      url: item.url,
      extraKeywords: keywords.map((k) => ({
        term: k.term,
        category: k.category,
        severity: k.severity,
      })),
    });

    const matchedKeywords = analysis.matchedSignals.map((s) => ({
      term: s.term,
      category: s.category,
      severity: s.weight >= 30 ? "high" : s.weight >= 18 ? "medium" : "low",
    }));

    const riskFlags = Array.from(
      new Set(analysis.matchedSignals.map((s) => `Flagged for Human Review: ${s.category}`))
    );

    evaluated.push({
      ...item,
      id: `hit-${urlHash}`,
      urlHash,
      matchedDistricts: analysis.matchedDistricts,
      matchedKeywords,
      matchedTargets: analysis.matchedTargets,
      manipulationTactics: analysis.manipulationTactics,
      riskScore: analysis.riskScore,
      alertLevel: analysis.alertLevel,
      disorderType: analysis.disorderType,
      reasonsBn: analysis.reasonsBn,
      reasonsEn: analysis.reasonsEn,
      requiresAutoAlert: analysis.requiresAutoAlert,
      riskFlags,
    });
  }

  const clusters = clusterNarratives(
    evaluated.map((h) => ({
      id: h.id,
      text: h.title,
      source: h.sourceName,
      publishedAt: h.publishedAt,
    })),
    0.34
  );
  const clusterByItem = new Map<string, string>();
  for (const cluster of clusters) {
    for (const itemId of cluster.itemIds) clusterByItem.set(itemId, cluster.clusterId);
  }
  for (const hit of evaluated) hit.clusterId = clusterByItem.get(hit.id);

  evaluated.sort(
    (a, b) =>
      b.riskScore - a.riskScore ||
      (b.publishedAt || "").localeCompare(a.publishedAt || "")
  );

  let persistedNewCount = 0;
  let autoAlertsCreated = 0;
  if (db) {
    for (const hit of evaluated) {
      if (hit.feedSourceId === "custom-adhoc") continue;
      const docRef = db.collection("feed_hits").doc(hit.urlHash);
      const snap = await docRef.get();
      if (!snap.exists) {
        await docRef.set({
          id: hit.urlHash,
          feedSourceId: hit.feedSourceId,
          title: hit.title,
          url: hit.url,
          urlHash: hit.urlHash,
          publishedAt: hit.publishedAt,
          snippet: hit.snippet,
          matchedDistrictsJson: JSON.stringify(hit.matchedDistricts),
          matchedKeywordsJson: JSON.stringify(hit.matchedKeywords),
          matchedTargetsJson: JSON.stringify(hit.matchedTargets),
          manipulationTacticsJson: JSON.stringify(hit.manipulationTactics),
          riskScore: hit.riskScore,
          alertLevel: hit.alertLevel,
          disorderType: hit.disorderType,
          riskFlagsJson: JSON.stringify(hit.riskFlags),
          clusterId: hit.clusterId ?? null,
          status: hit.requiresAutoAlert || hit.riskScore >= 20 ? "flagged" : "new",
          triageId: null,
          createdAt: scannedAt,
        });
        persistedNewCount += 1;

        if (hit.requiresAutoAlert || hit.riskScore >= 40) {
          const alertRes = await createAndDispatchAlert({
            sourceType: "rss_feed",
            sourceLabel: hit.sourceName || "Live Feed Monitor",
            title: hit.title,
            excerpt: hit.snippet || hit.title,
            url: hit.url,
            platform: "mainstream_media",
            districts: hit.matchedDistricts,
            matchedTargets: hit.matchedTargets,
            matchedTerms: hit.matchedKeywords.map((k) => k.term),
            manipulationTactics: hit.manipulationTactics,
            riskScore: hit.riskScore,
            alertLevel: hit.alertLevel === "none" ? "medium" : hit.alertLevel,
            disorderType: hit.disorderType,
            reasonsBn: hit.reasonsBn,
            reasonsEn: hit.reasonsEn,
            linkedFeedHitId: hit.urlHash,
          });
          if (!alertRes.deduplicated) autoAlertsCreated += 1;
        }
      }
    }
  }

  return {
    scannedAt,
    sourceReports,
    hits: evaluated,
    clusters,
    persistedNewCount,
    autoAlertsCreated,
  };
}
