"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  AlertTriangle,
  ExternalLink,
  FilePlus2,
  Flame,
  Radar,
  RefreshCw,
  Send,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { getAlertLevelMeta, getDisorderMeta, getDistrictLabel } from "@/lib/constants";
import { auth } from "@/lib/firebase";
import { formatBilingualDateTime } from "@/lib/i18n";
import { safeHref } from "@/lib/sanitize";

interface FeedSource {
  id: string;
  name: string;
  feedType: string;
  url: string;
  language: string;
  lastScannedAt: string | null;
  lastStatus: string | null;
}

interface FeedHit {
  id: string;
  title: string;
  url: string;
  publishedAt: string | null;
  snippet: string | null;
  sourceName?: string;
  matchedDistricts: string[];
  matchedKeywords: Array<{ term: string; category: string; severity: string }>;
  riskScore: number;
  alertLevel?: string;
  disorderType?: string;
  matchedTargets?: string[];
  riskFlags: string[];
  clusterId?: string;
}

interface NarrativeCluster {
  clusterId: string;
  representativeText: string;
  itemIds: string[];
  size: number;
  uniqueSources: number;
  isSpike: boolean;
  topKeywords: string[];
  averageSimilarity: number;
}

interface SourceReport {
  id: string;
  name: string;
  ok: boolean;
  itemCount: number;
  error?: string;
}

export function TabFeedScanner() {
  const { locale } = useLanguage();
  const [sources, setSources] = useState<FeedSource[]>([]);
  const [keywordCount, setKeywordCount] = useState(0);
  const [customUrl, setCustomUrl] = useState("");
  const [persist, setPersist] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isEditor, setIsEditor] = useState(false);

  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [reports, setReports] = useState<SourceReport[]>([]);
  const [hits, setHits] = useState<FeedHit[]>([]);
  const [clusters, setClusters] = useState<NarrativeCluster[]>([]);
  const [districtFilter, setDistrictFilter] = useState("all");
  const [onlyFlagged, setOnlyFlagged] = useState(false);

  useEffect(() => {
    fetch("/api/scan/feeds")
      .then((r) => r.json())
      .then((d) => {
        setSources(d.sources || []);
        setKeywordCount(d.keywordCount || 0);
        if (Array.isArray(d.recentHits) && d.recentHits.length > 0) {
          setHits(d.recentHits);
        }
      })
      .catch(() => {});

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setCurrentUser(fbUser);
      if (!fbUser) {
        setIsEditor(false);
        return;
      }
      try {
        const idToken = await fbUser.getIdToken();
        const res = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        const data = await res.json();
        setIsEditor(Boolean(data.authenticated));
      } catch {
        setIsEditor(false);
      }
    });

    return () => unsub();
  }, []);

  const handleRunScan = async (useCustom = false) => {
    setScanning(true);
    setError(null);
    setActionMsg(null);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const wantsPersist = isEditor && persist && Boolean(currentUser);
      if (wantsPersist && currentUser) {
        const idToken = await currentUser.getIdToken();
        headers.Authorization = `Bearer ${idToken}`;
      }
      const res = await fetch("/api/scan/feeds", {
        method: "POST",
        headers,
        body: JSON.stringify({
          customUrl: useCustom ? customUrl.trim() : "",
          persist: wantsPersist,
          maxPerSource: 20,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Feed scan failed.");
      setReports(data.sourceReports || []);
      setHits(data.hits || []);
      setClusters(data.clusters || []);
      if (data.persisted) {
        const alertNote =
          data.autoAlertsCreated > 0
            ? locale === "bn"
              ? ` (${data.autoAlertsCreated} টি অটো-অ্যালার্ট অ্যাডমিন ইনবক্সে পাঠানো হয়েছে!)`
              : ` (${data.autoAlertsCreated} auto-alerts dispatched to Admin Inbox!)`
            : "";
        setActionMsg(
          locale === "bn"
            ? `${data.persistedNewCount} টি নতুন আইটেম আর্কাইভে সংরক্ষিত হয়েছে${alertNote}`
            : `Saved ${data.persistedNewCount} new hits to archive${alertNote}`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed.");
    } finally {
      setScanning(false);
    }
  };

  const handlePromote = async (hit: FeedHit, action: "send_to_triage" | "create_draft") => {
    setActionMsg(null);
    setError(null);
    if (!isEditor || !currentUser) {
      setError(
        locale === "bn"
          ? "ট্রায়াজ কিউ বা খসড়া তৈরির জন্য অনুগ্রহ করে /admin পেজে সম্পাদক হিসেবে সাইন ইন করুন।"
          : "Sign in at /admin as an editor to send hits to the Triage Queue or create draft Fact-Checks."
      );
      return;
    }
    try {
      const idToken = await currentUser.getIdToken();
      const res = await fetch("/api/scan/feeds/promote", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          action,
          title: hit.title,
          url: hit.url,
          snippet: hit.snippet || "",
          district: hit.matchedDistricts[0] || "all_cht",
          sourceName: hit.sourceName || "RSS / GDELT Monitor",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed.");
      setActionMsg(
        action === "send_to_triage"
          ? locale === "bn"
            ? `ট্রায়াজ কিউতে যুক্ত হয়েছে (${data.trackingCode})।`
            : `Sent to Triage Queue (${data.trackingCode}).`
          : locale === "bn"
          ? `খসড়া ফ্যাক্ট-চেক তৈরি হয়েছে: ${data.slug}`
          : `Created draft Fact-Check: ${data.slug}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Promote failed.");
    }
  };

  const visibleHits = hits.filter((h) => {
    if (onlyFlagged && h.riskScore < 20) return false;
    if (districtFilter !== "all" && !h.matchedDistricts.includes(districtFilter)) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display flex items-center gap-2 text-xl font-bold">
              <Radar className="brand-text h-5 w-5" aria-hidden="true" />
              {locale === "bn"
                ? "লাইভ RSS / Atom ও GDELT Doc 2.0 মনিটর"
                : "Live RSS / Atom & GDELT Doc 2.0 Monitor"}
            </h2>
            <p className="text-muted mt-1 text-sm">
              {locale === "bn"
                ? `কোনো এপিআই কি ছাড়াই ${sources.length} টি কনফিগারকৃত ফিড ও ${keywordCount} টি ঝুঁকি-সংকেত কিওয়ার্ড দিয়ে রিয়েল-টাইম স্ক্যান ও ন্যারেটিভ ক্লাস্টারিং।`
                : `Zero-key real-time scan across ${sources.length} configured feeds and ${keywordCount} editable risk-signal lexicon terms with Unicode BN/EN narrative clustering.`}
            </p>
          </div>
          <button
            type="button"
            disabled={scanning}
            onClick={() => handleRunScan(false)}
            className="brand-bg inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-bold hover:opacity-90 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${scanning ? "animate-spin" : ""}`} aria-hidden="true" />
            {scanning
              ? locale === "bn"
                ? "লাইভ স্ক্যান চলছে..."
                : "Scanning live feeds..."
              : locale === "bn"
              ? "সকল ফিড স্ক্যান করুন"
              : "Scan Watchlist Now"}
          </button>
        </div>

        {/* Custom RSS / GDELT URL */}
        <div className="mt-5 grid gap-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-12">
          <div className="sm:col-span-9">
            <label htmlFor="custom-rss-url" className="block text-xs font-bold">
              {locale === "bn" ? "কাস্টম RSS / Atom / GDELT URL স্ক্যান করুন" : "Scan a Custom RSS / Atom / GDELT URL"}
            </label>
            <input
              id="custom-rss-url"
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://example.com/feed.xml"
              className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end sm:col-span-3">
            <button
              type="button"
              disabled={scanning || !customUrl.trim()}
              onClick={() => handleRunScan(true)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2 text-sm font-semibold hover:border-[var(--brand-primary)] disabled:opacity-50"
            >
              {locale === "bn" ? "এই ফিড স্ক্যান" : "Scan URL"}
            </button>
          </div>
        </div>

        {isEditor && (
          <label className="mt-3 inline-flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={persist}
              onChange={(e) => setPersist(e.target.checked)}
            />
            {locale === "bn"
              ? "নতুন হিটগুলো আর্কাইভ ডাটাবেসে সংরক্ষণ করুন (অ্যাডমিন মোড)"
              : "Persist new hits to the archive database (Editor mode)"}
          </label>
        )}

        <p className="text-muted mt-3 rounded border border-amber-600/30 bg-amber-500/10 px-3 py-2 text-xs">
          <strong>{locale === "bn" ? "সম্পাদকীয় সতর্কতা:" : "Editorial Safeguard:"}</strong>{" "}
          {locale === "bn"
            ? "কীওয়ার্ড ম্যাচগুলো কেবল 'Flagged for Human Review' হিসেবে চিহ্নিত হয় — কোনো শিরোনামকে স্বয়ংক্রিয়ভাবে মিথ্যা ঘোষণা করা হয় না।"
            : "Risk lexicon matches are strictly marked 'Flagged for Human Review' — automated monitoring never labels a headline False."}
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-700/40 bg-red-500/10 px-4 py-3 text-sm text-red-800 dark:text-red-300">
          {error}
        </div>
      )}
      {actionMsg && (
        <div role="status" className="rounded-lg border border-emerald-700/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300">
          {actionMsg}
        </div>
      )}

      {/* Source Health Report */}
      {reports.length > 0 && (
        <section className="surface-card rounded-xl p-5">
          <h3 className="font-display mb-3 text-sm font-bold uppercase tracking-wider">
            {locale === "bn" ? "ফিড উৎস স্ট্যাটাস" : "Source Fetch Status"}
          </h3>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {reports.map((r) => (
              <div key={r.id} className="surface-subtle flex items-center justify-between gap-2 rounded-md px-3 py-2 text-xs">
                <span className="truncate font-medium">{r.name}</span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 font-mono font-bold ${
                    r.ok
                      ? "bg-emerald-700/15 text-emerald-800 dark:text-emerald-300"
                      : "bg-red-700/15 text-red-800 dark:text-red-300"
                  }`}
                >
                  {r.ok ? `${r.itemCount} OK` : "ERR"}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Narrative Clusters */}
      {clusters.length > 0 && (
        <section className="surface-card rounded-xl p-5">
          <h3 className="font-display mb-3 flex items-center gap-2 text-lg font-bold">
            <Flame className="h-5 w-5 text-amber-600" aria-hidden="true" />
            {locale === "bn"
              ? `ন্যারেটিভ ক্লাস্টার (${clusters.filter((c) => c.size > 1).length} টি গ্রুপ)`
              : `Narrative Clusters (${clusters.filter((c) => c.size > 1).length} multi-item groups)`}
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {clusters.slice(0, 8).map((c) => (
              <div key={c.clusterId} className="surface-subtle rounded-lg p-3.5 text-xs">
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-[#0f4c5c] px-2 py-0.5 font-bold text-white">
                    {c.size} {locale === "bn" ? "টি শিরোনাম" : "headlines"}
                  </span>
                  <span className="rounded bg-[var(--bg-card)] px-2 py-0.5 font-semibold">
                    {c.uniqueSources} {locale === "bn" ? "উৎস" : "sources"}
                  </span>
                  {c.isSpike && (
                    <span className="rounded bg-amber-600 px-2 py-0.5 font-bold text-white">
                      {locale === "bn" ? "ভলিউম স্পাইক" : "VOLUME SPIKE"}
                    </span>
                  )}
                </div>
                <p className="font-semibold leading-snug">{c.representativeText}</p>
                {c.topKeywords.length > 0 && (
                  <p className="text-muted mt-1.5">
                    Keywords: {c.topKeywords.join(", ")} (sim {c.averageSimilarity})
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Results Filter Bar + Feed Hits */}
      <section className="surface-card rounded-xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold">
            {locale === "bn"
              ? `সনাক্তকৃত শিরোনামসমূহ (${visibleHits.length})`
              : `Detected Feed Hits (${visibleHits.length})`}
          </h3>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <select
              aria-label="Filter by district"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 py-1.5"
            >
              <option value="all">{locale === "bn" ? "সব জেলা" : "All Districts"}</option>
              <option value="rangamati">{getDistrictLabel("rangamati", locale)}</option>
              <option value="khagrachhari">{getDistrictLabel("khagrachhari", locale)}</option>
              <option value="bandarban">{getDistrictLabel("bandarban", locale)}</option>
              <option value="all_cht">{getDistrictLabel("all_cht", locale)}</option>
            </select>
            <label className="inline-flex items-center gap-1.5 font-semibold">
              <input
                type="checkbox"
                checked={onlyFlagged}
                onChange={(e) => setOnlyFlagged(e.target.checked)}
              />
              {locale === "bn" ? "কেবল ফ্ল্যাগকৃত" : "Flagged only"}
            </label>
          </div>
        </div>

        {visibleHits.length === 0 ? (
          <p className="text-muted py-8 text-center text-sm">
            {locale === "bn"
              ? "এখনো কোনো স্ক্যান চালানো হয়নি। লাইভ Google News RSS, Rumor Scanner ও GDELT থেকে তথ্য আনতে 'সকল ফিড স্ক্যান করুন' বাটনে ক্লিক করুন।"
              : "No hits loaded yet. Click 'Scan Watchlist Now' to fetch real-time Google News RSS, Rumor Scanner, Dismislab, Fact-Watch, and GDELT entries."}
          </p>
        ) : (
          <div className="space-y-3">
            {visibleHits.slice(0, 40).map((hit) => (
              <article key={hit.id} className="surface-subtle rounded-lg p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      {hit.riskScore >= 12 && (() => {
                        const lm = getAlertLevelMeta(hit.alertLevel || (hit.riskScore >= 72 ? "critical" : hit.riskScore >= 48 ? "high" : hit.riskScore >= 28 ? "medium" : "low"));
                        return (
                          <span className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 ${lm.badgeClass}`}>
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            {locale === "bn" ? lm.labelBn : lm.labelEn} ({hit.riskScore})
                          </span>
                        );
                      })()}
                      {hit.disorderType && hit.disorderType !== "none" && (() => {
                        const dm = getDisorderMeta(hit.disorderType);
                        return dm ? (
                          <span className={`rounded border px-2 py-0.5 ${dm.badgeClass}`}>
                            {locale === "bn" ? dm.labelBn : dm.labelEn}
                          </span>
                        ) : null;
                      })()}
                      {hit.matchedDistricts.map((d) => (
                        <span key={d} className="rounded bg-[#0f4c5c]/15 px-2 py-0.5 text-[#0f4c5c] dark:bg-[#4fb3bf]/20 dark:text-[#4fb3bf]">
                          {getDistrictLabel(d, locale)}
                        </span>
                      ))}
                      {hit.sourceName && (
                        <span className="text-muted font-medium">{hit.sourceName}</span>
                      )}
                    </div>
                    <h4 className="font-display text-base font-bold leading-snug">
                      <a
                        href={safeHref(hit.url)}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex items-center gap-1 hover:text-[var(--brand-primary)] hover:underline"
                      >
                        <span>{hit.title}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    </h4>
                    {hit.snippet && <p className="text-muted line-clamp-2 text-xs">{hit.snippet}</p>}
                    <div className="text-muted flex flex-wrap gap-3 text-[11px]">
                      {hit.publishedAt && <span>{formatBilingualDateTime(hit.publishedAt, locale)}</span>}
                      {hit.matchedKeywords.length > 0 && (
                        <span>
                          Matched: {hit.matchedKeywords.map((k) => k.term).join(", ")}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handlePromote(hit, "send_to_triage")}
                      className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-semibold hover:border-[var(--brand-primary)]"
                    >
                      <Send className="h-3 w-3" aria-hidden="true" />
                      {locale === "bn" ? "ট্রায়াজে পাঠান" : "Send to Triage"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePromote(hit, "create_draft")}
                      className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-semibold hover:border-[var(--brand-primary)]"
                    >
                      <FilePlus2 className="h-3 w-3" aria-hidden="true" />
                      {locale === "bn" ? "খসড়া ফ্যাক্ট-চেক" : "Create Draft"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
