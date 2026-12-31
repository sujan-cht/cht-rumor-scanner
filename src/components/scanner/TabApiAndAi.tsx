"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ExternalLink, KeyRound, SearchCheck, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { DISTRICTS } from "@/lib/constants";
import { safeHref } from "@/lib/sanitize";

interface FactCheckApiClaim {
  text?: string;
  claimant?: string;
  claimDate?: string;
  claimReview?: Array<{
    publisher?: { name?: string; site?: string };
    url?: string;
    title?: string;
    textualRating?: string;
    reviewDate?: string;
    languageCode?: string;
  }>;
}

export function TabApiAndAi() {
  const { locale } = useLanguage();

  // Google Fact Check API state
  const [fcQuery, setFcQuery] = useState("");
  const [fcConfigured, setFcConfigured] = useState<boolean | null>(null);
  const [fcLoading, setFcLoading] = useState(false);
  const [fcError, setFcError] = useState<string | null>(null);
  const [fcClaims, setFcClaims] = useState<FactCheckApiClaim[]>([]);

  // Gemini AI Assistant state
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiModel, setAiModel] = useState("gemini-helium");
  const [aiClaim, setAiClaim] = useState("");
  const [aiDistrict, setAiDistrict] = useState("all_cht");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiDraft, setAiDraft] = useState<string>("");
  const [aiCitations, setAiCitations] = useState<Array<{ title?: string; url?: string }>>([]);

  useEffect(() => {
    fetch("/api/scan/factcheck")
      .then((r) => r.json())
      .then((d) => setFcConfigured(Boolean(d.configured)))
      .catch(() => setFcConfigured(false));

    fetch("/api/scan/ai-assist")
      .then((r) => r.json())
      .then((d) => {
        setAiConfigured(Boolean(d.configured));
        if (d.model) setAiModel(d.model);
      })
      .catch(() => setAiConfigured(false));
  }, []);

  const handleFactCheckSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!fcQuery.trim()) return;
    setFcLoading(true);
    setFcError(null);
    try {
      const res = await fetch(
        `/api/scan/factcheck?q=${encodeURIComponent(fcQuery.trim())}`
      );
      const data = await res.json();
      setFcConfigured(Boolean(data.configured));
      if (data.error) setFcError(data.error);
      setFcClaims(data.claims || []);
    } catch (err) {
      setFcError(err instanceof Error ? err.message : "Query failed.");
    } finally {
      setFcLoading(false);
    }
  };

  const handleAiAssist = async (e: FormEvent) => {
    e.preventDefault();
    if (!aiClaim.trim()) return;
    setAiLoading(true);
    setAiError(null);
    setAiDraft("");
    setAiCitations([]);
    try {
      const res = await fetch("/api/scan/ai-assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claimText: aiClaim.trim(),
          district: aiDistrict,
          language: locale,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Assistant request failed.");
      setAiDraft(data.draft || "");
      setAiCitations(data.citations || []);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Google Fact Check Tools API */}
      <section className="surface-card rounded-xl p-5 sm:p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-bold">
          <SearchCheck className="brand-text h-5 w-5" aria-hidden="true" />
          Google Fact Check Tools API
        </h2>
        <p className="text-muted mt-1 text-sm">
          {locale === "bn"
            ? "বিশ্বব্যাপী প্রকাশিত ClaimReview ডাটাবেসে একই দাবি আগে যাচাই হয়েছে কি না খুঁজুন।"
            : "Search global published ClaimReview entries via factchecktools.googleapis.com."}
        </p>

        {fcConfigured === false && (
          <div className="surface-subtle mt-4 flex items-start gap-2.5 rounded-lg border-amber-600/30 p-3.5 text-xs">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <div>
              <p className="font-bold">Optional API Key Not Configured</p>
              <p className="text-muted mt-0.5">
                Add <code className="font-mono">GOOGLE_FACTCHECK_API_KEY=...</code> to{" "}
                <code className="font-mono">.env.local</code> and restart to enable live Google Fact Check API queries. Tabs A–D remain fully functional without any key.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleFactCheckSearch} className="mt-4 flex flex-wrap gap-2">
          <input
            type="text"
            value={fcQuery}
            onChange={(e) => setFcQuery(e.target.value)}
            placeholder={locale === "bn" ? "দাবি বা কিওয়ার্ড লিখুন..." : "Search published ClaimReviews..."}
            className="min-w-[240px] flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={fcLoading || fcConfigured === false}
            className="brand-bg rounded-md px-5 py-2 text-sm font-bold disabled:opacity-50"
          >
            {fcLoading ? "Searching..." : "Search API"}
          </button>
        </form>

        {fcError && <p role="alert" className="mt-3 text-xs text-red-700 dark:text-red-400">{fcError}</p>}

        {fcClaims.length > 0 && (
          <div className="mt-4 space-y-3">
            {fcClaims.map((claim, idx) => (
              <div key={idx} className="surface-subtle rounded-lg p-4 text-xs">
                <p className="font-bold">{claim.text}</p>
                {claim.claimReview?.map((rev, rIdx) => (
                  <div key={rIdx} className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
                    <div>
                      <span className="font-semibold">{rev.publisher?.name}</span>:{" "}
                      <span className="rounded bg-[#0f4c5c] px-1.5 py-0.5 font-bold text-white">
                        {rev.textualRating}
                      </span>
                    </div>
                    {rev.url && (
                      <a href={safeHref(rev.url)} target="_blank" rel="noopener noreferrer" className="brand-text inline-flex items-center gap-1 font-bold hover:underline">
                        Read Review <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Optional Gemini Verification Assistant */}
      <section className="surface-card rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display flex items-center gap-2 text-xl font-bold">
            <Sparkles className="brand-text h-5 w-5" aria-hidden="true" />
            {locale === "bn"
              ? "ঐচ্ছিক জেমিনি যাচাই সহায়ক (Google Search Grounded)"
              : "Optional Gemini Verification Assistant"}
          </h2>
          <span className="surface-subtle rounded px-2 py-0.5 font-mono text-[11px]">
            Model: {aiModel}
          </span>
        </div>
        <p className="text-muted mt-1 text-sm">
          {locale === "bn"
            ? "ভাইরাল বাংলা/ইংরেজি দাবিকে ছোট ছোট যাচাইযোগ্য অংশে ভাগ করে বাংলা, ইংরেজি, বর্মী, থাই ও হিন্দি/অসমীয়া সার্চ কোয়েরি এবং [Needs Verification] যুক্ত খসড়া ফ্যাক্ট ফাইল তৈরি করে। কোনো চূড়ান্ত রায় কখনো স্বয়ংক্রিয়ভাবে প্রকাশিত হয় না।"
            : "Decomposes a pasted claim into atomic assertions, produces reverse-search queries in Bangla, English, Burmese, Thai, and Hindi/Assamese, and drafts a Fact File scaffold with [Needs Verification] placeholders."}
        </p>

        {aiConfigured === false && (
          <div className="surface-subtle mt-4 flex items-start gap-2.5 rounded-lg border-amber-600/30 p-3.5 text-xs">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <div>
              <p className="font-bold">GEMINI_API_KEY Not Configured</p>
              <p className="text-muted mt-0.5">
                Add <code className="font-mono">GEMINI_API_KEY=...</code> to{" "}
                <code className="font-mono">.env.local</code> to enable the server-side Gemini drafting button. All forensic tools in Tabs A–D work fully offline/keyless.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleAiAssist} className="mt-4 space-y-3">
          <div>
            <label htmlFor="ai-claim-input" className="block text-xs font-bold">
              {locale === "bn" ? "ভাইরাল দাবি পেস্ট করুন" : "Paste Viral Claim (Bangla or English)"}
            </label>
            <textarea
              id="ai-claim-input"
              rows={4}
              value={aiClaim}
              onChange={(e) => setAiClaim(e.target.value)}
              placeholder={
                locale === "bn"
                  ? "এখানে যাচাইযোগ্য দাবি বা ফটোকার্ডের লেখা পেস্ট করুন..."
                  : "Paste claim text or photocard caption here..."
              }
              className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="District focus"
              value={aiDistrict}
              onChange={(e) => setAiDistrict(e.target.value)}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            >
              {DISTRICTS.map((d) => (
                <option key={d.key} value={d.key}>
                  {locale === "bn" ? d.labelBn : d.labelEn}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={aiLoading || aiConfigured === false || aiClaim.trim().length < 8}
              className="brand-bg rounded-md px-5 py-2 text-sm font-bold disabled:opacity-50"
            >
              {aiLoading
                ? locale === "bn"
                  ? "খসড়া তৈরি হচ্ছে..."
                  : "Drafting scaffold..."
                : locale === "bn"
                ? "যাচাই খসড়া তৈরি করুন"
                : "Generate Verification Draft"}
            </button>
          </div>
        </form>

        {aiError && <p role="alert" className="mt-3 text-xs text-red-700 dark:text-red-400">{aiError}</p>}

        {aiDraft && (
          <div className="mt-5 space-y-3 border-t border-[var(--border-subtle)] pt-4">
            <p className="rounded bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
              AI-generated research scaffold — human verification and editor sign-off are mandatory before publishing.
            </p>
            <pre className="surface-subtle max-h-[500px] overflow-auto whitespace-pre-wrap rounded-lg p-4 font-sans text-sm leading-relaxed">
              {aiDraft}
            </pre>
            {aiCitations.length > 0 && (
              <div className="text-xs">
                <h4 className="mb-1 font-bold">Grounded Search Sources</h4>
                <ul className="list-disc space-y-1 pl-5">
                  {aiCitations.map((c, i) => (
                    <li key={i}>
                      <a href={safeHref(c.url)} target="_blank" rel="noopener noreferrer" className="brand-text hover:underline">
                        {c.title || c.url}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
