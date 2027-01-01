"use client";

import {
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
  type DragEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  FileSearch,
  Lock,
  Send,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { VerdictBadge } from "./VerdictBadge";
import { PLATFORMS, getAlertLevelMeta, getDisorderMeta, getDistrictLabel } from "@/lib/constants";
import type { EditorialFactCheck, SubmittedCaseRecord } from "@/lib/editorial-types";
import { analyzeClaimContent } from "@/lib/hate-disinfo-detector";
import { findDuplicateFactChecks } from "@/services/factCheckService";

const TRACKER_KEY = "cht_fc_submitted_cases_v1";
const trackerListeners = new Set<() => void>();
function emitTracker() {
  for (const fn of trackerListeners) fn();
}
function subscribeTracker(cb: () => void) {
  trackerListeners.add(cb);
  return () => {
    trackerListeners.delete(cb);
  };
}

let cachedTrackerRaw: string | null = null;
let cachedTrackerParsed: SubmittedCaseRecord[] = [];
const EMPTY_TRACKER: SubmittedCaseRecord[] = [];

function getTrackerSnapshot(): SubmittedCaseRecord[] {
  if (typeof window === "undefined") return EMPTY_TRACKER;
  try {
    const raw = window.localStorage.getItem(TRACKER_KEY) || "[]";
    if (raw === cachedTrackerRaw) return cachedTrackerParsed;
    cachedTrackerRaw = raw;
    const parsed = JSON.parse(raw);
    cachedTrackerParsed = Array.isArray(parsed) ? (parsed as SubmittedCaseRecord[]) : [];
    return cachedTrackerParsed;
  } catch {
    return EMPTY_TRACKER;
  }
}

function saveTrackedCase(entry: SubmittedCaseRecord) {
  try {
    const existing = getTrackerSnapshot();
    const next = [entry, ...existing.filter((x) => x.trackingId !== entry.trackingId)].slice(0, 30);
    const raw = JSON.stringify(next);
    window.localStorage.setItem(TRACKER_KEY, raw);
    cachedTrackerRaw = raw;
    cachedTrackerParsed = next;
    emitTracker();
  } catch {
    // ignore storage errors
  }
}

function removeTrackedCase(trackingId: string) {
  try {
    const next = getTrackerSnapshot().filter((x) => x.trackingId !== trackingId);
    const raw = JSON.stringify(next);
    window.localStorage.setItem(TRACKER_KEY, raw);
    cachedTrackerRaw = raw;
    cachedTrackerParsed = next;
    emitTracker();
  } catch {
    // ignore storage errors
  }
}

function detectPlatformFromUrl(url: string): string {
  if (/facebook|fb\.com|fb\.watch/i.test(url)) return "facebook";
  if (/youtube|youtu\.be/i.test(url)) return "youtube";
  if (/tiktok/i.test(url)) return "tiktok";
  if (/x\.com|twitter/i.test(url)) return "x";
  if (/^https?:\/\//i.test(url)) return "mainstream_media";
  return "facebook";
}

const DISTRICT_CHIPS = [
  { key: "rangamati", bn: "রাঙামাটি", en: "Rangamati" },
  { key: "khagrachhari", bn: "খাগড়াছড়ি", en: "Khagrachhari" },
  { key: "bandarban", bn: "বান্দরবান", en: "Bandarban" },
  { key: "all_cht", bn: "অন্যান্য", en: "Other" },
];

export function TipLineForm({
  initialClaim = "",
  initialUrl = "",
  sourceType = "public_tip",
  existingFactChecks = [],
}: {
  initialClaim?: string;
  initialUrl?: string;
  sourceType?: "public_tip" | "bookmarklet" | "pwa_share" | "analyzer_report";
  existingFactChecks?: EditorialFactCheck[];
}) {
  const { locale } = useLanguage();
  const trackedCases = useSyncExternalStore(
    subscribeTracker,
    getTrackerSnapshot,
    () => EMPTY_TRACKER
  );

  const [tab, setTab] = useState<"new" | "tracker">("new");
  const [claimText, setClaimText] = useState(initialClaim);
  const [suspectUrl, setSuspectUrl] = useState(initialUrl);
  const [district, setDistrict] = useState("rangamati");
  const [platform, setPlatform] = useState(() => detectPlatformFromUrl(initialUrl));
  const [submitterNote, setSubmitterNote] = useState("");
  const [contactOptional, setContactOptional] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [pasteFeedback, setPasteFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    trackingCode: string;
    sha256: string | null;
    phash: string | null;
    autoAlerted?: boolean;
  } | null>(null);

  const duplicateMatches = useMemo(
    () => findDuplicateFactChecks(existingFactChecks, claimText, suspectUrl),
    [existingFactChecks, claimText, suspectUrl]
  );

  const liveRisk = useMemo(() => {
    if (claimText.trim().length < 10 && !suspectUrl.trim()) return null;
    return analyzeClaimContent(claimText, { url: suspectUrl.trim() || null });
  }, [claimText, suspectUrl]);

  const applyFile = useCallback(
    (next: File | null) => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFile(next);
      if (next && next.type.startsWith("image/")) {
        setPreviewUrl(URL.createObjectURL(next));
      } else {
        setPreviewUrl(null);
      }
    },
    [previewUrl]
  );

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        const trimmed = text.trim();
        setSuspectUrl(trimmed);
        setPlatform(detectPlatformFromUrl(trimmed));
        setPasteFeedback(locale === "bn" ? "পেস্ট হয়েছে" : "Pasted");
        window.setTimeout(() => setPasteFeedback(null), 1800);
      }
    } catch {
      setPasteFeedback(
        locale === "bn" ? "ক্লিপবোর্ড পড়া যায়নি" : "Clipboard unavailable"
      );
      window.setTimeout(() => setPasteFeedback(null), 2200);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped && /^image\/(jpeg|png|webp)$/i.test(dropped.type)) {
      applyFile(dropped);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("claimText", claimText);
      formData.append("suspectUrl", suspectUrl);
      formData.append("district", district);
      formData.append("platform", platform);
      formData.append("submitterNote", submitterNote);
      formData.append("contactOptional", contactOptional);
      formData.append("sourceType", sourceType);
      if (file) {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(
            locale === "bn"
              ? "ফাইলের আকার সর্বোচ্চ ৫ মেগাবাইট হতে পারে।"
              : "Screenshot file must be under 5 MB."
          );
        }
        formData.append("screenshot", file);
        try {
          const bitmap = await createImageBitmap(file);
          const { computeBrowserDHash } = await import("@/lib/phash");
          const dHash = await computeBrowserDHash(bitmap);
          bitmap.close();
          formData.append("phash", dHash);
        } catch {
          // Proceed without dHash if browser cannot decode bitmap
        }
      }

      const res = await fetch("/api/triage", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Submission failed.");
      }

      const trackingCode = String(data.trackingCode || `CHT-2027-${Math.floor(100 + Math.random() * 899)}`);
      saveTrackedCase({
        trackingId: trackingCode,
        claimText: claimText.trim(),
        suspectUrl: suspectUrl.trim(),
        district,
        submittedAt: new Date().toISOString(),
        stage: data.autoAlerted ? "investigating" : "submitted",
      });

      setReceipt({
        trackingCode,
        sha256: data.sha256 || null,
        phash: data.phash || null,
        autoAlerted: Boolean(data.autoAlerted),
      });
      setClaimText("");
      setSuspectUrl("");
      setSubmitterNote("");
      setContactOptional("");
      applyFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit tip.");
    } finally {
      setSubmitting(false);
    }
  };

  const toBnDigits = (s: string) =>
    locale === "bn" ? s.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : s;

  return (
    <div className="space-y-4">
      {/* Sub-tabs: New Report / My Reports Tracker */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1">
        <button
          type="button"
          onClick={() => setTab("new")}
          className={`inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-[12.5px] font-bold transition sm:gap-2 sm:text-sm ${
            tab === "new"
              ? "bg-[#0F4C5C] text-white dark:bg-[#38BDF8] dark:text-[#0B1120]"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{locale === "bn" ? "নতুন রিপোর্ট" : "New Report"}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("tracker")}
          className={`inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-[12.5px] font-bold transition sm:gap-2 sm:text-sm ${
            tab === "tracker"
              ? "bg-[#0F4C5C] text-white dark:bg-[#38BDF8] dark:text-[#0B1120]"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="sm:hidden">
            {locale === "bn"
              ? `আমার রিপোর্ট (${toBnDigits(String(trackedCases.length))})`
              : `My Reports (${trackedCases.length})`}
          </span>
          <span className="hidden sm:inline">
            {locale === "bn"
              ? `আমার রিপোর্টসমূহ (${toBnDigits(String(trackedCases.length))})`
              : `My Reports (${trackedCases.length})`}
          </span>
        </button>
      </div>

      {tab === "tracker" ? (
        <section className="app-card rounded-2xl p-5 sm:p-6">
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            {locale === "bn" ? "জমাকৃত রিপোর্টের অবস্থা" : "Submission Status Tracker"}
          </h2>
          <p className="text-muted mt-1 text-xs">
            {locale === "bn"
              ? "আপনার ডিভাইসে সংরক্ষিত ট্র্যাকিং আইডি দিয়ে যাচাইয়ের ৩টি ধাপ দেখুন। সার্ভারে কোনো ব্যক্তিগত পরিচয় রাখা হয় না।"
              : "Track locally saved case IDs across 3 verification stages. No personal identity is stored."}
          </p>

          {trackedCases.length === 0 ? (
            <div className="surface-subtle mt-5 rounded-xl border-dashed p-6 text-center text-sm">
              <p className="text-muted">
                {locale === "bn"
                  ? "আপনি এখনো কোনো রিপোর্ট জমা দেননি।"
                  : "No locally tracked submissions yet."}
              </p>
              <button
                type="button"
                onClick={() => setTab("new")}
                className="brand-bg mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-5 text-xs font-bold"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === "bn" ? "নতুন রিপোর্ট জমা দিন" : "Submit a Report"}</span>
              </button>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {trackedCases.map((entry) => {
                const matchedPublished = existingFactChecks.find(
                  (fc) =>
                    entry.linkedSlug === fc.slug ||
                    (entry.suspectUrl && fc.sourceUrl.includes(entry.suspectUrl))
                );
                const stage = matchedPublished ? "published" : entry.stage;
                const stageIdx = stage === "published" ? 2 : stage === "investigating" ? 1 : 0;

                return (
                  <li key={entry.trackingId} className="surface-subtle rounded-2xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-[#0F4C5C]/10 px-2.5 py-1 font-mono text-xs font-extrabold text-[#0F4C5C] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]">
                        #{entry.trackingId}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-muted text-xs">
                          {getDistrictLabel(entry.district, locale)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeTrackedCase(entry.trackingId)}
                          aria-label={locale === "bn" ? "তালিকা থেকে সরান" : "Remove from device"}
                          className="text-muted inline-flex h-8 w-8 items-center justify-center rounded-lg hover:text-[#B91C1C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm font-medium text-[var(--ink-primary)]">
                      {entry.claimText}
                    </p>

                    <div className="mt-3 grid grid-cols-3 gap-2 text-[11px] font-bold">
                      {[
                        { bn: "জমা পড়েছে", en: "Submitted" },
                        { bn: "অনুসন্ধান চলছে", en: "Investigating" },
                        { bn: "ফ্যাক্ট-চেক প্রকাশিত", en: "Published" },
                      ].map((label, idx) => (
                        <div
                          key={label.en}
                          className={`rounded-lg border px-2 py-1.5 text-center ${
                            idx <= stageIdx
                              ? "border-[#047857]/40 bg-[#ECFDF5] text-[#047857] dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-secondary)]"
                          }`}
                        >
                          {locale === "bn" ? label.bn : label.en}
                        </div>
                      ))}
                    </div>

                    {matchedPublished && (
                      <Link
                        href={`/fact-checks/${matchedPublished.slug}`}
                        className="brand-text mt-2.5 inline-flex items-center gap-1 text-xs font-bold hover:underline"
                      >
                        <span>
                          {locale === "bn" ? "প্রকাশিত ফ্যাক্ট-চেক পড়ুন" : "Read published fact-check"}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : receipt ? (
        <div className="app-card rounded-2xl border-[#6EE7B7] bg-[#ECFDF5]/60 p-6 sm:p-8 dark:border-emerald-800/60 dark:bg-emerald-950/25">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-6 w-6 shrink-0 text-[#047857] dark:text-emerald-400"
              aria-hidden="true"
            />
            <div className="space-y-3">
              <h2 className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
                {locale === "bn"
                  ? "আপনার রিপোর্ট সফলভাবে জমা হয়েছে"
                  : "Report Submitted Successfully"}
              </h2>
              <p className="text-muted text-sm leading-relaxed">
                {receipt.autoAlerted
                  ? locale === "bn"
                    ? "উচ্চ ঝুঁকি/অপপ্রচার সংকেত শনাক্ত হওয়ায় এটি স্বয়ংক্রিয়ভাবে অ্যাডমিনের তাৎক্ষণিক অ্যালার্ট ইনবক্স ও ট্রায়াজ কিউতে পাঠানো হয়েছে।"
                    : "Elevated risk signals triggered an immediate automated alert in the Admin Inbox and Triage Queue."
                  : locale === "bn"
                  ? "আমাদের সম্পাদকীয় টিমের যাচাই কিউতে এটি যুক্ত হয়েছে। আপনার ট্র্যাকিং কোডটি সংরক্ষিত হয়েছে:"
                  : "Your report entered the editorial triage queue. Your tracking ID has been saved locally:"}
              </p>
              <div className="inline-block rounded-xl border border-[#0F4C5C]/30 bg-[var(--bg-card)] px-4 py-2 font-mono text-lg font-extrabold text-[#0F4C5C] dark:text-[#38BDF8]">
                #{receipt.trackingCode}
              </div>
              {receipt.sha256 && (
                <p className="text-muted break-all font-mono text-[11px]">
                  <strong>SHA-256:</strong> {receipt.sha256}
                  {receipt.phash ? ` | dHash: ${receipt.phash}` : ""}
                </p>
              )}
              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setTab("tracker")}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#0F4C5C] bg-[var(--bg-card)] px-4 text-sm font-bold text-[#0F4C5C] dark:border-[#38BDF8] dark:text-[#38BDF8]"
                >
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  <span>{locale === "bn" ? "অবস্থা দেখুন" : "View Status Tracker"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="brand-bg min-h-11 rounded-xl px-5 text-sm font-bold"
                >
                  {locale === "bn" ? "আরেকটি রিপোর্ট পাঠান" : "Submit Another"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="app-card space-y-5 rounded-2xl p-4 sm:p-6">
          {/* Emerald Privacy Banner (Board 1 Screen 04) */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#6EE7B7] bg-[#ECFDF5] px-4 py-3 text-[#064E3B] dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-200">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
            <div className="text-[13px] leading-snug">
              <strong className="block font-bold">
                {locale === "bn"
                  ? "১০০% গোপনীয়তা নিশ্চিত"
                  : "100% Anonymous — No Identity Stored"}
              </strong>
              <span className="text-[12.5px]">
                {locale === "bn"
                  ? "আপনার নাম, ফোন নম্বর বা আইপি সংরক্ষণ করা হয় না। কেবল রেট-লিমিটের জন্য অস্থায়ী হ্যাশ ব্যবহৃত হয়।"
                  : "Your name, phone number, and raw IP are never stored. Your submission goes directly to editors."}
              </span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C] dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {/* URL Input with One-Tap Paste Button */}
          <div>
            <label htmlFor="tip-url" className="block text-[13.5px] font-bold text-[var(--ink-primary)]">
              {locale === "bn"
                ? "দাবির লিংক বা পোস্টের ইউআরএল (ঐচ্ছিক)"
                : "URL or Link of the Claim (Optional)"}
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                id="tip-url"
                type="url"
                placeholder="https://facebook.com/posts/..."
                value={suspectUrl}
                onChange={(e) => {
                  setSuspectUrl(e.target.value);
                  setPlatform(detectPlatformFromUrl(e.target.value));
                }}
                className="min-h-11 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 text-sm text-[var(--ink-primary)]"
              />
              <button
                type="button"
                onClick={handlePaste}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 text-xs font-bold text-[var(--ink-primary)] transition hover:border-[#0F4C5C] hover:text-[#0F4C5C] dark:hover:border-[#38BDF8]"
              >
                <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
                <span>{pasteFeedback || (locale === "bn" ? "পেস্ট" : "Paste")}</span>
              </button>
            </div>
          </div>

          {/* Claim Description Textarea w/ Character Counter */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="tip-claim" className="block text-[13.5px] font-bold text-[var(--ink-primary)]">
                {locale === "bn"
                  ? "গুজব বা দাবির বিবরণ লিখুন *"
                  : "Describe the Claim or Rumor *"}
              </label>
              <span className="text-muted font-mono text-[11.5px]">
                {toBnDigits(`${claimText.length}/3000`)}
              </span>
            </div>
            <textarea
              id="tip-claim"
              required
              minLength={10}
              maxLength={3000}
              rows={4}
              placeholder={
                locale === "bn"
                  ? "কী প্রচার হচ্ছে, কোথায় এবং কবে দেখেছেন লিখুন (ন্যূনতম ১০ অক্ষর)..."
                  : "Describe the claim, viral rumor, or context (min 10 characters)..."
              }
              value={claimText}
              onChange={(e) => setClaimText(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink-primary)]"
            />
          </div>

          {/* Smart Pre-Submit Duplicate Detector */}
          {duplicateMatches.length > 0 && (
            <div
              role="status"
              className="rounded-2xl border border-[#7DD3FC] bg-[#F0F9FF] p-4 dark:border-sky-800/60 dark:bg-sky-950/35"
            >
              <p className="flex items-center gap-1.5 text-[13px] font-bold text-[#0369A1] dark:text-sky-300">
                <FileSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {locale === "bn"
                    ? "এই বিষয়ে ইতোমধ্যে একটি ফ্যাক্ট-চেক রয়েছে — এখনই পড়ুন:"
                    : "Related verified fact-checks already exist — read now:"}
                </span>
              </p>
              <ul className="mt-2.5 space-y-2">
                {duplicateMatches.map((m) => (
                  <li key={m.id}>
                    <Link
                      href={`/fact-checks/${m.slug}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs transition hover:border-[#0369A1]"
                    >
                      <span className="line-clamp-1 font-semibold text-[var(--ink-primary)]">
                        {locale === "bn" ? m.titleBn : m.titleEn}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <VerdictBadge verdict={m.verdict} locale={locale} size="xs" />
                        <ArrowRight className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Live Handbook Risk Preview */}
          {liveRisk && liveRisk.riskScore >= 20 && (
            <div className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-xs dark:border-amber-800/60 dark:bg-amber-950/30">
              <div className="flex flex-wrap items-center gap-2 font-bold text-[#B45309] dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {locale === "bn"
                    ? `স্বয়ংক্রিয় প্রাক-বিশ্লেষণ: ${getAlertLevelMeta(liveRisk.alertLevel).labelBn} (${toBnDigits(String(liveRisk.riskScore))}/১০০)`
                    : `Auto Risk Preview: ${getAlertLevelMeta(liveRisk.alertLevel).labelEn} (${liveRisk.riskScore}/100)`}
                </span>
                {getDisorderMeta(liveRisk.disorderType) && (
                  <span className="rounded bg-black/10 px-2 py-0.5 dark:bg-white/15">
                    {locale === "bn"
                      ? getDisorderMeta(liveRisk.disorderType)!.labelBn
                      : getDisorderMeta(liveRisk.disorderType)!.labelEn}
                  </span>
                )}
              </div>
              <p className="text-muted mt-1">
                {locale === "bn"
                  ? "জমা দেওয়ার সাথে সাথে এটি অ্যাডমিনের কাছে জরুরি অ্যালার্ট হিসেবে চলে যাবে।"
                  : "High-risk hate or disinformation signals dispatch immediately to the Admin Alert Inbox."}
              </p>
            </div>
          )}

          {/* District Chips (Board 1 Screen 04) */}
          <div>
            <span className="block text-[13.5px] font-bold text-[var(--ink-primary)]">
              {locale === "bn"
                ? "জেলা নির্বাচন করুন *"
                : "District (Select primary location) *"}
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {DISTRICT_CHIPS.map((chip) => {
                const active = district === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setDistrict(chip.key)}
                    className={`inline-flex min-h-[42px] items-center rounded-xl border px-4 text-[13px] font-semibold transition ${
                      active
                        ? "border-[#0F4C5C] bg-[#0F4C5C] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0B1120]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--ink-primary)] hover:border-[#0F4C5C]"
                    }`}
                  >
                    {locale === "bn" ? chip.bn : chip.en}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Drag-and-Drop Screenshot Upload w/ Preview */}
          <div>
            <label htmlFor="tip-file" className="block text-[13.5px] font-bold text-[var(--ink-primary)]">
              {locale === "bn"
                ? "স্ক্রিনশট বা প্রমাণ সংযুক্ত করুন (ঐচ্ছিক, সর্বোচ্চ ৫ MB)"
                : "Attach Screenshot or Evidence (Optional, max 5 MB)"}
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`mt-1.5 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
                dragActive
                  ? "border-[#0F4C5C] bg-[#0F4C5C]/5 dark:border-[#38BDF8]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-page)]"
              }`}
            >
              {previewUrl ? (
                <div className="relative w-full max-w-xs overflow-hidden rounded-xl border border-[var(--border-subtle)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Uploaded screenshot preview"
                    className="max-h-48 w-full object-contain bg-[var(--bg-card)]"
                  />
                  <button
                    type="button"
                    onClick={() => applyFile(null)}
                    aria-label={locale === "bn" ? "ছবি মুছুন" : "Remove image"}
                    className="absolute top-2 right-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/75 text-white hover:bg-slate-950"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <p className="text-muted bg-[var(--bg-card)] px-2 py-1 text-[11px] truncate">
                    {file?.name} ({Math.round((file?.size || 0) / 1024)} KB)
                  </p>
                </div>
              ) : (
                <>
                  <UploadCloud className="brand-text h-7 w-7" aria-hidden="true" />
                  <p className="text-xs font-semibold text-[var(--ink-primary)]">
                    {locale === "bn"
                      ? "ছবি টেনে এনে ছাড়ুন অথবা ফাইল বেছে নিন"
                      : "Drag and drop screenshot, or tap to choose"}
                  </p>
                  <p className="text-muted text-[11px]">JPG, PNG, WebP • Max 5 MB</p>
                  <label
                    htmlFor="tip-file"
                    className="mt-1 inline-flex min-h-10 cursor-pointer items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 text-xs font-bold text-[var(--ink-primary)] hover:border-[#0F4C5C]"
                  >
                    {locale === "bn" ? "ফাইল নির্বাচন করুন" : "Select Image"}
                  </label>
                </>
              )}
              <input
                id="tip-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => applyFile(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
            </div>
          </div>

          {/* Optional Platform / Context / Contact Details */}
          <details className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3">
            <summary className="cursor-pointer text-xs font-bold text-[var(--ink-secondary)]">
              {locale === "bn"
                ? "অতিরিক্ত তথ্য (প্ল্যাটফর্ম, প্রেক্ষাপট ও ঐচ্ছিক যোগাযোগ)"
                : "Additional options (Platform, context & optional contact)"}
            </summary>
            <div className="mt-3 space-y-3">
              <div>
                <label htmlFor="tip-platform" className="block text-xs font-bold">
                  {locale === "bn" ? "প্ল্যাটফর্ম উৎস" : "Platform Source"}
                </label>
                <select
                  id="tip-platform"
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {locale === "bn" ? p.labelBn : p.labelEn}
                    </option>
                  ))}
                  <option value="other">{locale === "bn" ? "অন্যান্য" : "Other"}</option>
                </select>
              </div>
              <div>
                <label htmlFor="tip-note" className="block text-xs font-bold">
                  {locale === "bn" ? "অতিরিক্ত প্রেক্ষাপট (ঐচ্ছিক)" : "Additional Context (Optional)"}
                </label>
                <textarea
                  id="tip-note"
                  rows={2}
                  maxLength={1500}
                  value={submitterNote}
                  onChange={(e) => setSubmitterNote(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="tip-contact" className="block text-xs font-bold">
                  {locale === "bn"
                    ? "ঐচ্ছিক যোগাযোগ (ফাঁকা রাখতে পারেন)"
                    : "Optional Contact (May leave blank)"}
                </label>
                <input
                  id="tip-contact"
                  type="text"
                  maxLength={200}
                  autoComplete="email"
                  value={contactOptional}
                  onChange={(e) => setContactOptional(e.target.value)}
                  placeholder={locale === "bn" ? "ইমেইল বা সিগন্যাল" : "Email or Signal handle"}
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm"
                />
              </div>
            </div>
          </details>

          <p className="text-muted flex items-center gap-1.5 text-[11.5px]">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {locale === "bn"
                ? "সংযুক্ত স্ক্রিনশট কেবল অনুমোদিত সম্পাদকদের জন্য নিরাপদে সংরক্ষিত থাকে।"
                : "Uploaded evidence is visible strictly to authenticated editors."}
            </span>
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="brand-bg inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold transition disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>
              {submitting
                ? locale === "bn"
                  ? "জমা হচ্ছে..."
                  : "Submitting..."
                : locale === "bn"
                ? "যাচাইয়ের জন্য জমা দিন"
                : "Submit for Verification"}
            </span>
          </button>
        </form>
      )}
    </div>
  );
}
