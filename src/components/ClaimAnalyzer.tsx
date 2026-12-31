"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import {
  FIRST_DRAFT_7_TYPES,
  getAlertLevelMeta,
  getDisorderMeta,
  getDistrictLabel,
  getTacticMeta,
} from "@/lib/constants";
import { analyzeClaimContent, analyzeUrlRisk } from "@/lib/hate-disinfo-detector";

const SAMPLE_CLAIMS = {
  bn: [
    "জরুরি! রাঙ্গামাটির সাজেকে এখনই সবাইকে জানান, ডিলিট হওয়ার আগে শেয়ার করুন — বিদেশি ষড়যন্ত্র ও ভুয়া ফটোকার্ড ভাইরাল!",
    "খাগড়াছড়িতে পুরোনো মিয়ানমারের ভিডিও দিয়ে বিভ্রান্তিকর দাবি প্রচার",
  ],
  en: [
    "Urgent alert! Share before deleted: unverified clash & foreign conspiracy plot rumor targeting Rangamati indigenous villages",
    "Fake photocard impersonating mainstream media spreading in Bandarban",
  ],
};

const PILLAR_CHECKS = [
  {
    key: "provenance",
    bn: "১. মূল উৎস (Provenance): এটিই কি প্রথম ও আসল ছবি/ভিডিও/পোস্ট?",
    en: "1. Provenance: Is this the original piece of content?",
  },
  {
    key: "source",
    bn: "২. আপলোডকারী (Source): কে পোস্ট করেছে ও তার পরিচয় কি নির্ভরযোগ্য?",
    en: "2. Source: Who uploaded or first published this claim?",
  },
  {
    key: "date",
    bn: "৩. তারিখ ও সময়কাল (Date): ঘটনাটি কবে ঘটেছিল? পুরোনো ক্লিপ নয় তো?",
    en: "3. Date: When was it actually recorded or published?",
  },
  {
    key: "location",
    bn: "৪. স্থান (Location): সাইনবোর্ড, ভাষা ও ভূপ্রকৃতি কি পার্বত্য চট্টগ্রামের সাথে মেলে?",
    en: "4. Location: Do signage, landmarks, and terrain match CHT?",
  },
];

export function ClaimAnalyzer({
  initialText = "",
  initialUrl = "",
}: {
  initialText?: string;
  initialUrl?: string;
}) {
  const { locale } = useLanguage();
  const [text, setText] = useState(initialText);
  const [url, setUrl] = useState(initialUrl);
  const [checkedPillars, setCheckedPillars] = useState<Record<string, boolean>>({});
  const [sending, setSending] = useState(false);
  const [reportReceipt, setReportReceipt] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  const analysis = useMemo(() => {
    if (text.trim().length < 3 && !url.trim()) return null;
    return analyzeClaimContent(text, { url: url.trim() || null });
  }, [text, url]);

  const urlRisk = useMemo(() => {
    if (!url.trim()) return null;
    return analyzeUrlRisk(url.trim());
  }, [url]);

  const togglePillar = (key: string) => {
    setCheckedPillars((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSendToAdmin = async () => {
    if (!text.trim() && !url.trim()) return;
    setSending(true);
    setReportError(null);
    setReportReceipt(null);
    try {
      const claimPayload =
        text.trim().length >= 10
          ? text.trim()
          : `${text.trim()} — Suspect URL: ${url.trim()}`.trim();
      const res = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claimText: claimPayload.length >= 10 ? claimPayload : `Suspect claim link: ${claimPayload}`,
          suspectUrl: url.trim(),
          district: (analysis?.matchedDistricts[0] as "rangamati" | "khagrachhari" | "bandarban" | "all_cht") || "all_cht",
          platform: /facebook|fb\.com|fb\.watch/i.test(url)
            ? "facebook"
            : /youtube|youtu\.be/i.test(url)
            ? "youtube"
            : /tiktok/i.test(url)
            ? "tiktok"
            : /x\.com|twitter/i.test(url)
            ? "x"
            : "mainstream_media",
          submitterNote: analysis
            ? `Analyzer Risk: ${analysis.riskScore}/100 (${analysis.alertLevel}), Disorder: ${analysis.disorderType}, Tactics: ${analysis.manipulationTactics.join(", ")}`
            : "Sent from Quick Claim Analyzer",
          sourceType: "analyzer_report",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send alert.");
      setReportReceipt(data.trackingCode);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : "Failed to notify admin.");
    } finally {
      setSending(false);
    }
  };

  const disorderMeta = analysis ? getDisorderMeta(analysis.disorderType) : null;
  const levelMeta = analysis ? getAlertLevelMeta(analysis.alertLevel) : null;

  return (
    <div className="space-y-6">
      <section className="app-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display flex items-center gap-2 text-xl font-bold">
              <ShieldAlert className="brand-text h-5 w-5" aria-hidden="true" />
              {locale === "bn"
                ? "হ্যান্ডবুক-ভিত্তিক তাৎক্ষণিক দাবি ও বিদ্বেষ বিশ্লেষক"
                : "Instant Handbook-Based Claim & Hate-Speech Analyzer"}
            </h2>
            <p className="text-muted mt-1 text-sm">
              {locale === "bn"
                ? "যেকোনো বাংলা, ইংরেজি বা বাংলিশ পোস্ট, গুজব বা লিংক পেস্ট করুন — ব্রাউজারেই (অফলাইনেও কার্যকর) মিস/ডিস/ম্যালইনফরমেশন, পার্বত্য চট্টগ্রাম বিদ্বেষ ও ম্যানিপুলেশন সংকেত সনাক্ত হবে।"
                : "Paste any Bangla, English, or Banglish post or link. Runs locally with zero API keys to flag mis-/dis-/malinformation, anti-Indigenous hate cues, and manipulation tactics."}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="analyzer-text" className="block text-xs font-bold">
              {locale === "bn" ? "সন্দেহভাজন পোস্ট, ক্যাপশন বা সংবাদ শিরোনাম" : "Suspect Post, Caption, or Headline"}
            </label>
            <textarea
              id="analyzer-text"
              rows={4}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setReportReceipt(null);
              }}
              placeholder={
                locale === "bn"
                  ? "ফেসবুক, ইউটিউব, টিকটক, হোয়াটসঅ্যাপ বা অনলাইন নিউজের লেখা এখানে পেস্ট করুন..."
                  : "Paste text from Facebook, YouTube, TikTok, WhatsApp, or an online article..."
              }
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm leading-relaxed"
            />
          </div>

          <div>
            <label htmlFor="analyzer-url" className="block text-xs font-bold">
              {locale === "bn" ? "সন্দেহভাজন লিংক / URL (ঐচ্ছিক)" : "Suspect Link / URL (Optional)"}
            </label>
            <input
              id="analyzer-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-muted font-semibold">
              {locale === "bn" ? "নমুনা পরীক্ষা:" : "Try sample:"}
            </span>
            {(locale === "bn" ? SAMPLE_CLAIMS.bn : SAMPLE_CLAIMS.en).map((sample, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setText(sample)}
                className="surface-subtle rounded-full px-3 py-1 font-medium transition hover:border-[var(--brand-primary)]"
              >
                {sample.slice(0, 38)}…
              </button>
            ))}
          </div>
        </div>
      </section>

      {analysis && (
        <div className="space-y-5">
          {/* Risk Overview Card */}
          <section className="app-card rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {levelMeta && (
                    <span className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold uppercase ${levelMeta.badgeClass}`}>
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      {locale === "bn" ? levelMeta.labelBn : levelMeta.labelEn} ({analysis.riskScore}/100)
                    </span>
                  )}
                  {disorderMeta && (
                    <span className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-bold ${disorderMeta.badgeClass}`}>
                      {locale === "bn" ? disorderMeta.labelBn : disorderMeta.labelEn}
                    </span>
                  )}
                  {analysis.isDebunkContext && (
                    <span className="inline-flex items-center rounded-lg bg-emerald-700/15 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                      {locale === "bn" ? "সম্ভবত যাচাই/ফ্যাক্ট-চেক পোস্ট" : "Likely Fact-Check / Debunk Context"}
                    </span>
                  )}
                </div>
                <p className="text-muted text-xs">
                  {locale === "bn"
                    ? "স্বয়ংক্রিয় প্রাক-বিশ্লেষণ — এটি কোনো চূড়ান্ত রায় নয়। মানব সম্পাদকের যাচাই বাধ্যতামূলক।"
                    : "Automated early-warning triage only — never a final verdict. Human editorial verification required."}
                </p>
              </div>

              <button
                type="button"
                disabled={sending}
                onClick={handleSendToAdmin}
                className="brand-bg inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold shadow-xs transition active:scale-[0.98] disabled:opacity-60"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {sending
                  ? locale === "bn"
                    ? "অ্যাডমিনকে পাঠানো হচ্ছে..."
                    : "Alerting Admin..."
                  : locale === "bn"
                  ? "অ্যাডমিনের কাছে যাচাইয়ে পাঠান"
                  : "Send Alert to Admin"}
              </button>
            </div>

            {/* Risk Bar */}
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  analysis.riskScore >= 72
                    ? "bg-red-700"
                    : analysis.riskScore >= 48
                    ? "bg-orange-600"
                    : analysis.riskScore >= 28
                    ? "bg-amber-500"
                    : "bg-emerald-600"
                }`}
                style={{ width: `${Math.max(4, analysis.riskScore)}%` }}
              />
            </div>

            {reportReceipt && (
              <div role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-700/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>
                  {locale === "bn"
                    ? `সফল! অ্যাডমিন অ্যালার্ট ইনবক্স ও ট্রায়াজ কিউতে পাঠানো হয়েছে। ট্র্যাকিং কোড: ${reportReceipt}`
                    : `Sent to Admin Alert Inbox & Triage Queue! Tracking code: ${reportReceipt}`}
                </span>
              </div>
            )}
            {reportError && (
              <div role="alert" className="mt-4 rounded-xl border border-red-700/40 bg-red-500/10 px-4 py-3 text-xs text-red-800 dark:text-red-300">
                {reportError}
              </div>
            )}

            <p className="surface-subtle mt-4 rounded-xl p-3.5 text-sm font-medium leading-relaxed">
              {locale === "bn" ? analysis.recommendedActionBn : analysis.recommendedActionEn}
            </p>

            {/* Matched Targets & Districts */}
            {(analysis.matchedDistricts.length > 0 || analysis.matchedTargets.length > 0) && (
              <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
                {analysis.matchedDistricts.map((d) => (
                  <span key={d} className="rounded-full bg-[#0f4c5c]/12 px-2.5 py-1 font-bold text-[#0f4c5c] dark:bg-[#4fb3bf]/20 dark:text-[#4fb3bf]">
                    {getDistrictLabel(d, locale)}
                  </span>
                ))}
                {analysis.matchedTargets.slice(0, 6).map((t) => (
                  <span key={t} className="surface-subtle rounded-full px-2.5 py-1 font-medium">
                    {t}
                  </span>
                ))}
              </div>
            )}

            {/* URL Lookalike Risk Warnings */}
            {urlRisk && urlRisk.flags.length > 0 && (
              <div className="mt-4 space-y-2 rounded-xl border border-orange-600/35 bg-orange-500/10 p-3.5 text-xs">
                <p className="font-bold text-orange-900 dark:text-orange-200">
                  {locale === "bn"
                    ? `ডোমেইন ঝুঁকি বিশ্লেষণ (${urlRisk.hostname}):`
                    : `Domain Risk Findings (${urlRisk.hostname}):`}
                </p>
                <ul className="list-disc space-y-1 pl-5">
                  {urlRisk.flags.map((f) => (
                    <li key={f.code}>{locale === "bn" ? f.labelBn : f.labelEn}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Detection Reasons */}
            {(analysis.reasonsBn.length > 0 || analysis.reasonsEn.length > 0) && (
              <div className="mt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                  {locale === "bn" ? "শনাক্তকৃত সংকেতসমূহ" : "Detected Signals & Red Flags"}
                </h3>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {(locale === "bn" ? analysis.reasonsBn : analysis.reasonsEn).map((r, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <AlertTriangle className="mt-1 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Manipulation Tactics & Inoculation Hints */}
            {analysis.manipulationTactics.length > 0 && (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {analysis.manipulationTactics.map((tk) => {
                  const meta = getTacticMeta(tk);
                  if (!meta) return null;
                  return (
                    <div key={tk} className="surface-subtle rounded-xl p-3.5 text-xs">
                      <p className="font-bold text-[var(--ink-primary)]">
                        {locale === "bn" ? meta.labelBn : meta.labelEn}
                      </p>
                      <p className="text-muted mt-1 leading-relaxed">
                        {locale === "bn" ? meta.prebunkBn : meta.prebunkEn}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* First Draft 7 Types */}
            {analysis.likelySevenTypes.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-muted font-bold">
                  {locale === "bn" ? "First Draft শ্রেণি:" : "First Draft Types:"}
                </span>
                {analysis.likelySevenTypes.map((key) => {
                  const meta = FIRST_DRAFT_7_TYPES.find((f) => f.key === key);
                  if (!meta) return null;
                  return (
                    <span key={key} className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2 py-0.5 font-semibold">
                      {locale === "bn" ? meta.labelBn : meta.labelEn}
                    </span>
                  );
                })}
              </div>
            )}
          </section>

          {/* Verification 4-Pillar Checklist + Cross-Search */}
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="app-card rounded-2xl p-5">
              <h3 className="font-display mb-3 flex items-center gap-2 text-base font-bold">
                <ShieldCheck className="brand-text h-5 w-5" aria-hidden="true" />
                {locale === "bn"
                  ? "Verification Handbook: ৪ স্তম্ভ চেকলিস্ট"
                  : "Verification Handbook: 4-Pillar Check"}
              </h3>
              <ul className="space-y-2.5 text-sm">
                {PILLAR_CHECKS.map((p) => (
                  <li key={p.key}>
                    <label className="surface-subtle flex cursor-pointer items-start gap-2.5 rounded-xl p-3">
                      <input
                        type="checkbox"
                        checked={Boolean(checkedPillars[p.key])}
                        onChange={() => togglePillar(p.key)}
                        className="mt-1 h-4 w-4 shrink-0"
                      />
                      <span className={checkedPillars[p.key] ? "line-through opacity-70" : ""}>
                        {locale === "bn" ? p.bn : p.en}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>

            <section className="app-card rounded-2xl p-5">
              <h3 className="font-display mb-3 flex items-center gap-2 text-base font-bold">
                <Search className="brand-text h-5 w-5" aria-hidden="true" />
                {locale === "bn"
                  ? "তাৎক্ষণিক ক্রস-সার্চ লঞ্চার"
                  : "Instant Cross-Search Launchers"}
              </h3>
              <div className="grid gap-2 text-xs font-bold">
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(analysis.suggestedQueries.factCheckSite)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-subtle flex items-center justify-between rounded-xl px-3.5 py-3 hover:border-[var(--brand-primary)]"
                >
                  <span>Rumor Scanner / Dismislab / Fact-Watch</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(analysis.suggestedQueries.bn)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-subtle flex items-center justify-between rounded-xl px-3.5 py-3 hover:border-[var(--brand-primary)]"
                >
                  <span>{locale === "bn" ? "Google বাংলা যাচাই সার্চ" : "Google Bangla Verification Search"}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(analysis.suggestedQueries.en)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-subtle flex items-center justify-between rounded-xl px-3.5 py-3 hover:border-[var(--brand-primary)]"
                >
                  <span>{locale === "bn" ? "Google ইংরেজি সংবাদ সার্চ" : "Google English News Search"}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
                {url.trim() && (
                  <a
                    href={`https://web.archive.org/save/${encodeURIComponent(url.trim())}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="brand-bg flex items-center justify-between rounded-xl px-3.5 py-3"
                  >
                    <span>{locale === "bn" ? "Wayback Machine-এ সংরক্ষণ করুন" : "Save Snapshot to Wayback Machine"}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
