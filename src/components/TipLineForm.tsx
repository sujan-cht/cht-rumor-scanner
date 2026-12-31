"use client";

import { useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, CheckCircle2, Lock, Send, UploadCloud } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { DISTRICTS, PLATFORMS, getAlertLevelMeta, getDisorderMeta } from "@/lib/constants";
import { analyzeClaimContent } from "@/lib/hate-disinfo-detector";

export function TipLineForm({
  initialClaim = "",
  initialUrl = "",
  sourceType = "public_tip",
}: {
  initialClaim?: string;
  initialUrl?: string;
  sourceType?: "public_tip" | "bookmarklet" | "pwa_share" | "analyzer_report";
}) {
  const { locale } = useLanguage();
  const [claimText, setClaimText] = useState(initialClaim);
  const [suspectUrl, setSuspectUrl] = useState(initialUrl);
  const [district, setDistrict] = useState("rangamati");
  const [platform, setPlatform] = useState(() => {
    if (/facebook|fb\.com|fb\.watch/i.test(initialUrl)) return "facebook";
    if (/youtube|youtu\.be/i.test(initialUrl)) return "youtube";
    if (/tiktok/i.test(initialUrl)) return "tiktok";
    if (/x\.com|twitter/i.test(initialUrl)) return "x";
    if (/^https?:\/\//i.test(initialUrl)) return "mainstream_media";
    return "facebook";
  });
  const [submitterNote, setSubmitterNote] = useState("");
  const [contactOptional, setContactOptional] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    trackingCode: string;
    sha256: string | null;
    phash: string | null;
    autoAlerted?: boolean;
    alertLevel?: string;
    riskScore?: number;
  } | null>(null);

  // Instant handbook-based pre-submission risk preview
  const liveRisk = useMemo(() => {
    if (claimText.trim().length < 10 && !suspectUrl.trim()) return null;
    return analyzeClaimContent(claimText, { url: suspectUrl.trim() || null });
  }, [claimText, suspectUrl]);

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

      setReceipt({
        trackingCode: data.trackingCode,
        sha256: data.sha256,
        phash: data.phash,
        autoAlerted: data.autoAlerted,
        alertLevel: data.alertLevel,
        riskScore: data.riskScore,
      });
      setClaimText("");
      setSuspectUrl("");
      setSubmitterNote("");
      setContactOptional("");
      setFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit tip.");
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="app-card rounded-2xl border-emerald-700/40 p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-bold">
              {locale === "bn" ? "আপনার তথ্য সফলভাবে গৃহীত হয়েছে" : "Tip Received Successfully"}
            </h2>
            <p className="text-muted text-sm">
              {receipt.autoAlerted
                ? locale === "bn"
                  ? "উচ্চ ঝুঁকি/অপপ্রচার সংকেত থাকায় এটি স্বয়ংক্রিয়ভাবে অ্যাডমিনের তাৎক্ষণিক অ্যালার্ট ইনবক্স ও ট্রায়াজ কিউতে পাঠানো হয়েছে।"
                  : "Because elevated risk signals were detected, an automated alert was immediately dispatched to the Admin Alert Inbox and Triage Queue."
                : locale === "bn"
                ? "আমাদের সম্পাদকীয় টিমের ট্রায়াজ কিউতে এটি যুক্ত হয়েছে। রেফারেন্সের জন্য ট্র্যাকিং কোডটি সংরক্ষণ করুন:"
                : "Your submission has entered the Editor Triage Queue. Save this tracking code for reference:"}
            </p>
            <div className="surface-subtle inline-block rounded-xl px-4 py-2 font-mono text-lg font-bold">
              {receipt.trackingCode}
            </div>
            {receipt.sha256 && (
              <p className="text-muted break-all font-mono text-xs">
                <strong>SHA-256:</strong> {receipt.sha256}
                {receipt.phash ? ` | dHash: ${receipt.phash}` : ""}
              </p>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="brand-bg min-h-11 rounded-xl px-5 py-2.5 text-sm font-bold"
              >
                {locale === "bn" ? "আরেকটি তথ্য পাঠান" : "Submit another tip"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="app-card space-y-5 rounded-2xl p-5 sm:p-8">
      {error && (
        <div role="alert" className="rounded-xl border border-red-700/40 bg-red-500/10 px-4 py-3 text-sm text-red-800 dark:text-red-300">
          {error}
        </div>
      )}

      {liveRisk && liveRisk.riskScore >= 20 && (
        <div className="rounded-xl border border-amber-600/35 bg-amber-500/10 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
            <span>
              {locale === "bn"
                ? `স্বয়ংক্রিয় প্রাক-বিশ্লেষণ: ${getAlertLevelMeta(liveRisk.alertLevel).labelBn} (${liveRisk.riskScore}/100)`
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
              : "Submitting this will automatically send a priority alert to the Admin Alert Inbox."}
          </p>
        </div>
      )}

      <div>
        <label htmlFor="tip-claim" className="block text-sm font-bold">
          {locale === "bn" ? "সন্দেহভাজন দাবি বা গুজবের বিবরণ *" : "Suspect Claim / Rumor Description *"}
        </label>
        <p id="tip-claim-hint" className="text-muted mt-0.5 text-xs">
          {locale === "bn"
            ? "কমপক্ষে ১০ অক্ষরে কী প্রচার হচ্ছে, কোথায় এবং কবে দেখেছেন লিখুন।"
            : "Describe what is being claimed, where it appeared, and approximate date (min 10 chars)."}
        </p>
        <textarea
          id="tip-claim"
          required
          minLength={10}
          maxLength={3000}
          rows={4}
          aria-describedby="tip-claim-hint"
          value={claimText}
          onChange={(e) => setClaimText(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="tip-district" className="block text-sm font-bold">
            {locale === "bn" ? "জেলা / অঞ্চল *" : "District / Region *"}
          </label>
          <select
            id="tip-district"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
          >
            {DISTRICTS.map((d) => (
              <option key={d.key} value={d.key}>
                {locale === "bn" ? d.labelBn : d.labelEn}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tip-platform" className="block text-sm font-bold">
            {locale === "bn" ? "প্ল্যাটফর্ম উৎস *" : "Platform Source *"}
          </label>
          <select
            id="tip-platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
          >
            {PLATFORMS.map((p) => (
              <option key={p.key} value={p.key}>
                {locale === "bn" ? p.labelBn : p.labelEn}
              </option>
            ))}
            <option value="other">{locale === "bn" ? "অন্যান্য" : "Other"}</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="tip-url" className="block text-sm font-bold">
          {locale === "bn" ? "সন্দেহভাজন পোস্ট বা প্রতিবেদনের লিংক (ঐচ্ছিক)" : "Suspect Post / Article URL (Optional)"}
        </label>
        <input
          id="tip-url"
          type="url"
          placeholder="https://..."
          value={suspectUrl}
          onChange={(e) => setSuspectUrl(e.target.value)}
          className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="tip-file" className="block text-sm font-bold">
          {locale === "bn" ? "স্ক্রিনশট বা ছবি সংযুক্ত করুন (JPG/PNG/WebP, সর্বোচ্চ ৫ MB)" : "Attach Screenshot / Image (JPG/PNG/WebP, max 5 MB)"}
        </label>
        <div className="surface-subtle mt-1.5 flex items-center gap-3 rounded-xl border-dashed px-4 py-3">
          <UploadCloud className="brand-text h-5 w-5 shrink-0" aria-hidden="true" />
          <input
            id="tip-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="w-full text-xs"
          />
        </div>
        {file && (
          <p className="text-muted mt-1 text-xs">
            Selected: {file.name} ({Math.round(file.size / 1024)} KB)
          </p>
        )}
      </div>

      <div>
        <label htmlFor="tip-note" className="block text-sm font-bold">
          {locale === "bn" ? "অতিরিক্ত প্রেক্ষাপট (ঐচ্ছিক)" : "Additional Context (Optional)"}
        </label>
        <textarea
          id="tip-note"
          rows={2}
          maxLength={1500}
          value={submitterNote}
          onChange={(e) => setSubmitterNote(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="tip-contact" className="block text-sm font-bold">
          {locale === "bn" ? "যোগাযোগের মাধ্যম — সম্পূর্ণ ঐচ্ছিক ও গোপনীয়" : "Optional Contact (Strictly Confidential)"}
        </label>
        <input
          id="tip-contact"
          type="text"
          maxLength={200}
          autoComplete="email"
          value={contactOptional}
          onChange={(e) => setContactOptional(e.target.value)}
          placeholder={locale === "bn" ? "ইমেইল বা সিগন্যাল (ফাঁকা রাখতে পারেন)" : "Email or Signal handle (may leave blank)"}
          className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-sm"
        />
      </div>

      <div className="surface-subtle text-muted flex items-start gap-2 rounded-xl p-3.5 text-xs">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          {locale === "bn"
            ? "সংযুক্ত স্ক্রিনশট কেবল অনুমোদিত সম্পাদকদের জন্য সংরক্ষিত থাকে। পাবলিক ওয়েবরুটে প্রকাশ করা হয় না এবং আপনার আইপি অ্যাড্রেস কেবল হ্যাশ আকারে রেট-লিমিটের জন্য ব্যবহৃত হয়।"
            : "Uploaded screenshots are stored privately for authenticated editors only and are never served publicly. IPs are HMAC-hashed solely for rate limiting."}
        </p>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="brand-bg inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold transition hover:opacity-90 active:scale-[0.99] disabled:opacity-60 sm:w-auto"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        {submitting
          ? locale === "bn"
            ? "জমা হচ্ছে..."
            : "Submitting..."
          : locale === "bn"
          ? "ট্রায়াজ কিউ ও অ্যালার্টে পাঠান"
          : "Submit to Triage & Alert Desk"}
      </button>
    </form>
  );
}
