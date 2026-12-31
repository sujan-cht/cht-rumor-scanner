"use client";

import { useState, type FormEvent } from "react";
import {
  Archive,
  ExternalLink,
  Globe,
  Search,
  ShieldAlert,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { formatBilingualDateTime } from "@/lib/i18n";
import { safeHref } from "@/lib/sanitize";

interface UrlScanResult {
  requestedUrl: string;
  finalUrl: string;
  status: number;
  contentType: string;
  redirectChain: Array<{ url: string; status: number }>;
  byteLength: number;
  truncated: boolean;
  htmlSha256: string;
  metadata: {
    title: string;
    canonical: string;
    description: string;
    ogTitle: string;
    ogSiteName: string;
    ogImage: string;
    author: string;
    publishedTime: string;
    modifiedTime: string;
  };
  jsonLd: unknown[];
  rdap: {
    domain: string;
    available: boolean;
    registeredAt?: string | null;
    updatedAt?: string | null;
    expiresAt?: string | null;
    ageDays?: number | null;
    registrar?: string | null;
    statuses?: string[];
    note?: string;
  };
  urlRisk?: {
    hostname: string;
    riskScore: number;
    flags: Array<{ code: string; severity: string; labelBn: string; labelEn: string }>;
    impersonationTarget: string | null;
    suspiciousTld: boolean;
    isPunycode: boolean;
    isIpLiteral: boolean;
  };
  contentRisk?: {
    riskScore: number;
    alertLevel: string;
    disorderType: string;
    requiresAutoAlert: boolean;
    matchedTargets: string[];
    manipulationTactics: string[];
    reasonsBn: string[];
    reasonsEn: string[];
  };
  archiveLinks: {
    waybackSave: string;
    waybackLookup: string;
    archiveToday: string;
    archiveTodayLookup: string;
  };
  capturedAt: string;
}

const OFFICIAL_CROSS_CHECKS = [
  { label: "BG Press Gazettes (dpp.gov.bd)", domain: "site:dpp.gov.bd" },
  { label: "ISPR Bangladesh (ispr.gov.bd)", domain: "site:ispr.gov.bd" },
  { label: "Rumor Scanner", domain: "site:rumorscanner.com" },
  { label: "Dismislab", domain: "site:dismislab.com" },
  { label: "Fact-Watch", domain: "site:fact-watch.org" },
  { label: "Prothom Alo", domain: "site:prothomalo.com" },
  { label: "The Daily Star", domain: "site:thedailystar.net" },
  { label: "New Age", domain: "site:newagebd.net" },
  { label: "bdnews24", domain: "site:bdnews24.com" },
];

export function TabUrlForensics() {
  const { locale } = useLanguage();
  const [urlInput, setUrlInput] = useState("");
  const [crossQuery, setCrossQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UrlScanResult | null>(null);
  const [alertSending, setAlertSending] = useState(false);
  const [alertReceipt, setAlertReceipt] = useState<string | null>(null);

  const handleInspect = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    setAlertReceipt(null);
    try {
      const res = await fetch("/api/scan/url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "URL inspection failed.");
      setResult(data as UrlScanResult);
      if (!crossQuery && data.metadata?.title) {
        setCrossQuery(String(data.metadata.title).slice(0, 80));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Inspection failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendUrlAlert = async () => {
    if (!result) return;
    setAlertSending(true);
    setError(null);
    try {
      const res = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claimText: `${result.metadata.title || result.finalUrl} — ${result.metadata.description || ""}`.trim().slice(0, 2900),
          suspectUrl: result.finalUrl,
          district: "all_cht",
          platform: "mainstream_media",
          submitterNote: `URL Forensics Alert • Domain risk: ${result.urlRisk?.riskScore ?? 0}/100, Content risk: ${result.contentRisk?.riskScore ?? 0}/100 (${result.contentRisk?.disorderType ?? "none"})`,
          sourceType: "analyzer_report",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to alert admin.");
      setAlertReceipt(data.trackingCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Alert failed.");
    } finally {
      setAlertSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* URL Inspector Form */}
      <section className="surface-card rounded-xl p-5 sm:p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-bold">
          <Globe className="brand-text h-5 w-5" aria-hidden="true" />
          {locale === "bn"
            ? "URL ফরেনসিক, RDAP ডোমেইন বয়স ও আর্কাইভিং"
            : "URL Forensics, RDAP Domain Age & Archiving"}
        </h2>
        <p className="text-muted mt-1 text-sm">
          {locale === "bn"
            ? "SSRF-সুরক্ষিত সার্ভার-সাইড ফেচারের মাধ্যমে রিডাইরেক্ট চেইন, OpenGraph, JSON-LD, HTML SHA-256 ও ডোমেইন রেজিস্ট্রেশন তারিখ যাচাই করুন।"
            : "Inspect HTTP redirects, canonical URLs, OpenGraph metadata, JSON-LD, HTML SHA-256 digest, and public RDAP domain registration dates (SSRF-protected)."}
        </p>

        <form onSubmit={handleInspect} className="mt-4 flex flex-wrap gap-2">
          <label htmlFor="url-forensics-input" className="sr-only">
            Target URL
          </label>
          <input
            id="url-forensics-input"
            type="url"
            required
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.org/news-article"
            className="min-w-[260px] flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="brand-bg rounded-md px-5 py-2 text-sm font-bold hover:opacity-90 disabled:opacity-60"
          >
            {loading
              ? locale === "bn"
                ? "বিশ্লেষণ চলছে..."
                : "Inspecting..."
              : locale === "bn"
              ? "লিংক বিশ্লেষণ করুন"
              : "Inspect URL"}
          </button>
        </form>
      </section>

      {error && (
        <div role="alert" className="rounded-lg border border-red-700/40 bg-red-500/10 px-4 py-3 text-sm text-red-800 dark:text-red-300">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-5">
          {/* Domain Impersonation & Content Risk Panel */}
          {(result.urlRisk || result.contentRisk) && (
            <section className="app-card rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display flex items-center gap-2 text-base font-bold">
                    <ShieldAlert className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    {locale === "bn" ? "ডোমেইন ও কন্টেন্ট ঝুঁকি মূল্যায়ন" : "Domain & Content Risk Assessment"}
                  </h3>
                  <p className="text-muted mt-0.5 text-xs">
                    {locale === "bn"
                      ? `ডোমেইন ঝুঁকি: ${result.urlRisk?.riskScore ?? 0}/100 • কন্টেন্ট ঝুঁকি: ${result.contentRisk?.riskScore ?? 0}/100 (${result.contentRisk?.disorderType ?? "none"})`
                      : `Domain risk: ${result.urlRisk?.riskScore ?? 0}/100 • Content risk: ${result.contentRisk?.riskScore ?? 0}/100 (${result.contentRisk?.disorderType ?? "none"})`}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={alertSending}
                  onClick={handleSendUrlAlert}
                  className="brand-bg inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
                >
                  {alertSending
                    ? locale === "bn" ? "পাঠানো হচ্ছে..." : "Sending..."
                    : locale === "bn" ? "অ্যাডমিনের কাছে রিপোর্ট করুন" : "Send Alert to Admin"}
                </button>
              </div>
              {alertReceipt && (
                <p role="status" className="mt-3 rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  {locale === "bn"
                    ? `অ্যাডমিন ইনবক্সে পাঠানো হয়েছে (${alertReceipt})।`
                    : `Sent to Admin Inbox (${alertReceipt}).`}
                </p>
              )}
              {result.urlRisk && result.urlRisk.flags.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 rounded-xl border border-orange-600/35 bg-orange-500/10 p-3 pl-7 text-xs">
                  {result.urlRisk.flags.map((f) => (
                    <li key={f.code}>{locale === "bn" ? f.labelBn : f.labelEn}</li>
                  ))}
                </ul>
              )}
              {result.contentRisk && (result.contentRisk.reasonsBn.length > 0 || result.contentRisk.reasonsEn.length > 0) && (
                <ul className="mt-3 list-disc space-y-1 rounded-xl bg-[var(--bg-subtle)] p-3 pl-7 text-xs">
                  {(locale === "bn" ? result.contentRisk.reasonsBn : result.contentRisk.reasonsEn).map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Archive Launchers */}
          <section className="surface-card rounded-xl p-5">
            <h3 className="font-display mb-3 flex items-center gap-2 text-base font-bold">
              <Archive className="brand-text h-4 w-4" aria-hidden="true" />
              {locale === "bn" ? "এক-ক্লিকে স্থায়ী আর্কাইভিং" : "One-Click Permanent Archiving"}
            </h3>
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <a
                href={safeHref(result.archiveLinks.waybackSave)}
                target="_blank"
                rel="noopener noreferrer"
                className="brand-bg inline-flex items-center gap-1.5 rounded-md px-3.5 py-2"
              >
                Save to Wayback Machine <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={safeHref(result.archiveLinks.waybackLookup)}
                target="_blank"
                rel="noopener noreferrer"
                className="surface-subtle inline-flex items-center gap-1.5 rounded-md px-3.5 py-2"
              >
                Wayback History <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={safeHref(result.archiveLinks.archiveToday)}
                target="_blank"
                rel="noopener noreferrer"
                className="surface-subtle inline-flex items-center gap-1.5 rounded-md px-3.5 py-2"
              >
                Save to archive.today <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={safeHref(result.archiveLinks.archiveTodayLookup)}
                target="_blank"
                rel="noopener noreferrer"
                className="surface-subtle inline-flex items-center gap-1.5 rounded-md px-3.5 py-2"
              >
                Lookup archive.today <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </section>

          {/* RDAP Domain Age */}
          <section className="surface-card rounded-xl p-5">
            <h3 className="font-display mb-2 text-base font-bold">
              RDAP Domain Registration & Age ({result.rdap.domain})
            </h3>
            {result.rdap.available ? (
              <div className="space-y-2 text-xs">
                {result.rdap.ageDays !== null && result.rdap.ageDays !== undefined && result.rdap.ageDays < 90 && (
                  <div className="flex items-center gap-2 rounded bg-amber-500/15 px-3 py-2 font-bold text-amber-900 dark:text-amber-200">
                    <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Newly registered domain ({result.rdap.ageDays} days old) — scrutinize carefully for impersonation!
                  </div>
                )}
                <dl className="grid gap-3 sm:grid-cols-3">
                  <div className="surface-subtle rounded p-3">
                    <dt className="text-muted font-semibold">Registered</dt>
                    <dd className="mt-0.5 font-mono">
                      {result.rdap.registeredAt ? formatBilingualDateTime(result.rdap.registeredAt, locale) : "—"}
                    </dd>
                  </div>
                  <div className="surface-subtle rounded p-3">
                    <dt className="text-muted font-semibold">Last Updated</dt>
                    <dd className="mt-0.5 font-mono">
                      {result.rdap.updatedAt ? formatBilingualDateTime(result.rdap.updatedAt, locale) : "—"}
                    </dd>
                  </div>
                  <div className="surface-subtle rounded p-3">
                    <dt className="text-muted font-semibold">Age / Registrar</dt>
                    <dd className="mt-0.5 font-mono">
                      {result.rdap.ageDays !== null ? `${result.rdap.ageDays} days` : "—"}
                      {result.rdap.registrar ? ` • ${result.rdap.registrar}` : ""}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="text-muted text-xs">{result.rdap.note || "No public RDAP record available."}</p>
            )}
          </section>

          {/* HTTP & Metadata Snapshot */}
          <section className="surface-card space-y-4 rounded-xl p-5 text-xs">
            <h3 className="font-display text-base font-bold">HTTP & Metadata Snapshot</h3>
            <dl className="grid gap-3 sm:grid-cols-2">
              <div className="surface-subtle rounded p-3">
                <dt className="text-muted font-semibold">HTTP Status & Content-Type</dt>
                <dd className="mt-0.5 font-mono">{result.status} • {result.contentType}</dd>
              </div>
              <div className="surface-subtle rounded p-3">
                <dt className="text-muted font-semibold">Size / Captured</dt>
                <dd className="mt-0.5 font-mono">
                  {(result.byteLength / 1024).toFixed(1)} KB {result.truncated ? "(truncated)" : ""}
                </dd>
              </div>
              <div className="surface-subtle rounded p-3 sm:col-span-2">
                <dt className="text-muted font-semibold">Final URL</dt>
                <dd className="mt-0.5 break-all font-mono">{result.finalUrl}</dd>
              </div>
              <div className="surface-subtle rounded p-3 sm:col-span-2">
                <dt className="text-muted font-semibold">HTML Body SHA-256 Digest</dt>
                <dd className="mt-0.5 break-all font-mono">{result.htmlSha256}</dd>
              </div>
              <div className="surface-subtle rounded p-3">
                <dt className="text-muted font-semibold">Page Title</dt>
                <dd className="mt-0.5 font-medium">{result.metadata.title || "—"}</dd>
              </div>
              <div className="surface-subtle rounded p-3">
                <dt className="text-muted font-semibold">Canonical / Author</dt>
                <dd className="mt-0.5 break-all">
                  {result.metadata.canonical || "—"} {result.metadata.author ? `• ${result.metadata.author}` : ""}
                </dd>
              </div>
              <div className="surface-subtle rounded p-3">
                <dt className="text-muted font-semibold">Published Time</dt>
                <dd className="mt-0.5 font-mono">{result.metadata.publishedTime || "—"}</dd>
              </div>
              <div className="surface-subtle rounded p-3">
                <dt className="text-muted font-semibold">Modified Time</dt>
                <dd className="mt-0.5 font-mono">{result.metadata.modifiedTime || "—"}</dd>
              </div>
            </dl>

            {result.redirectChain.length > 0 && (
              <div>
                <h4 className="mb-1 font-bold">Redirect Chain</h4>
                <ol className="list-decimal space-y-1 pl-5 font-mono text-[11px]">
                  {result.redirectChain.map((hop, idx) => (
                    <li key={idx}>[{hop.status}] {hop.url}</li>
                  ))}
                </ol>
              </div>
            )}

            {result.jsonLd.length > 0 && (
              <div>
                <h4 className="mb-1 font-bold">Extracted JSON-LD ({result.jsonLd.length})</h4>
                <pre className="surface-subtle max-h-60 overflow-auto rounded p-3 font-mono text-[11px]">
                  {JSON.stringify(result.jsonLd, null, 2)}
                </pre>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Official & Fact-Check Cross-Search Panel */}
      <section className="surface-card rounded-xl p-5 sm:p-6">
        <h3 className="font-display mb-2 flex items-center gap-2 text-lg font-bold">
          <Search className="brand-text h-5 w-5" aria-hidden="true" />
          {locale === "bn"
            ? "সরকারি ও ফ্যাক্ট-চেক ক্রস-সার্চ প্যানেল"
            : "Quick Official & Fact-Check Cross-Search Panel"}
        </h3>
        <label htmlFor="cross-search-query" className="text-muted block text-xs">
          {locale === "bn"
            ? "কিওয়ার্ড লিখুন এবং এক ক্লিকে সংশ্লিষ্ট সরকারি গেজেট, আইএসপিআর ও জাতীয় সংবাদমাধ্যমে খুঁজুন:"
            : "Enter claim keywords to launch pre-filled searches across official Bangladesh portals and newsrooms:"}
        </label>
        <input
          id="cross-search-query"
          type="text"
          value={crossQuery}
          onChange={(e) => setCrossQuery(e.target.value)}
          placeholder={locale === "bn" ? "যেমন: রাঙ্গামাটি প্রজ্ঞাপন বা সাজেক" : "e.g., Rangamati gazette or Khagrachhari"}
          className="mt-2 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
        />
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {OFFICIAL_CROSS_CHECKS.map((site) => {
            const q = `${site.domain} ${crossQuery.trim() || "Chittagong Hill Tracts"}`;
            const href = `https://www.google.com/search?q=${encodeURIComponent(q)}`;
            return (
              <a
                key={site.label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="surface-subtle flex items-center justify-between gap-2 rounded-md px-3 py-2 text-xs font-semibold hover:border-[var(--brand-primary)]"
              >
                <span className="truncate">{site.label}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}
