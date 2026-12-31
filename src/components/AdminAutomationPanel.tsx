"use client";

import { useState } from "react";
import {
  BookmarkPlus,
  CheckCircle2,
  ClipboardCopy,
  Radio,
  Send,
  ShieldCheck,
  Webhook,
  XCircle,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";

interface ChannelStatus {
  firestore: boolean;
  telegram: boolean;
  webhook: boolean;
  email: boolean;
  ingestSecretConfigured: boolean;
  cronSecretConfigured: boolean;
}

const GOOGLE_ALERT_QUERIES = [
  {
    label: "CHT Hate Speech / Rumors (BN)",
    query: '("পার্বত্য চট্টগ্রাম" OR "রাঙ্গামাটি" OR "খাগড়াছড়ি" OR "বান্দরবান") ("গুজব" OR "ভুয়া" OR "বিদ্বেষ" OR "অপপ্রচার" OR "বিচ্ছিন্নতাবাদী" OR "ফটোকার্ড")',
  },
  {
    label: "Indigenous / Jumma / Pahari (BN)",
    query: '("আদিবাসী" OR "জুম্ম" OR "পাহাড়ি" OR "চাকমা" OR "মারমা" OR "ত্রিপুরা") ("ষড়যন্ত্র" OR "হামলা" OR "বর্জন" OR "বিতাড়ন" OR "গুজব")',
  },
  {
    label: "CHT Disinformation & Conflict (EN)",
    query: '("Chittagong Hill Tracts" OR "Rangamati" OR "Khagrachhari" OR "Bandarban" OR "Jumma") ("rumor" OR "fake" OR "disinformation" OR "propaganda" OR "separatist")',
  },
];

export function AdminAutomationPanel({
  channels,
  siteUrl,
  onSendTestAlert,
}: {
  channels: ChannelStatus | null;
  siteUrl: string;
  onSendTestAlert: () => Promise<string>;
}) {
  const { locale } = useLanguage();
  const [testing, setTesting] = useState(false);
  const [testMsg, setTestMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const origin =
    siteUrl ||
    (typeof window !== "undefined" ? window.location.origin : "https://your-domain.com");

  // Single-click bookmarklet allowing reviewers to report ANY Facebook/YouTube/X/news page instantly
  const bookmarkletHref = `javascript:(function(){var u=encodeURIComponent(location.href);var t=encodeURIComponent((window.getSelection&&window.getSelection().toString())||document.title||'');window.open('${origin}/submit?source=bookmarklet&url='+u+'&text='+t,'_blank');})();`;

  const curlSnippet = `curl -X POST "${origin}/api/alerts/ingest" \\
  -H "Authorization: Bearer YOUR_ALERT_INGEST_SECRET" \\
  -H "Content-Type: application/json" \\
  -d '{
    "title": "Suspect CHT social media claim",
    "text": "Excerpt from Facebook/YouTube/X/news post mentioning Rangamati or Indigenous groups",
    "url": "https://example.com/post",
    "platform": "facebook",
    "sourceLabel": "n8n / RSSHub / Monitoring Bot"
  }'`;

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestMsg(null);
    try {
      const msg = await onSendTestAlert();
      setTestMsg(msg);
    } finally {
      setTesting(false);
    }
  };

  const channelItems = [
    { name: "Firestore Admin Inbox", ok: true, env: "Always active (built-in)" },
    { name: "Telegram Bot Push", ok: Boolean(channels?.telegram), env: "TELEGRAM_BOT_TOKEN + TELEGRAM_ADMIN_CHAT_ID" },
    { name: "Discord / Slack / Webhook", ok: Boolean(channels?.webhook), env: "ADMIN_ALERT_WEBHOOK_URL" },
    { name: "Email Alerts (Resend)", ok: Boolean(channels?.email), env: "RESEND_API_KEY + ADMIN_ALERT_EMAIL" },
    { name: "Inbound Watcher API", ok: Boolean(channels?.ingestSecretConfigured), env: "ALERT_INGEST_SECRET" },
    { name: "Scheduled Feed Cron", ok: Boolean(channels?.cronSecretConfigured), env: "SCAN_CRON_SECRET" },
  ];

  return (
    <div className="space-y-5">
      {/* Live Alert Channel Health */}
      <section className="app-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display flex items-center gap-2 text-xl font-bold">
              <Radio className="brand-text h-5 w-5" aria-hidden="true" />
              {locale === "bn"
                ? "স্বয়ংক্রিয় অ্যাডমিন অ্যালার্ট চ্যানেলসমূহ"
                : "Automated Admin Alert Channels"}
            </h2>
            <p className="text-muted mt-1 text-xs sm:text-sm">
              {locale === "bn"
                ? "যেকোনো উচ্চ ঝুঁকিপূর্ণ ফিড হিট, টিপ-লাইন রিপোর্ট বা ওয়েবহুক এন্ট্রি সবসময় Firestore ইনবক্সে আসে এবং কনফিগার করা থাকলে Telegram/Webhook/Email-এ তাৎক্ষণিকভাবে যায়।"
                : "Every flagged feed hit, tip-line report, or webhook item hits the Firestore Alert Inbox and dispatches to any configured external push channel."}
            </p>
          </div>
          <button
            type="button"
            disabled={testing}
            onClick={handleTest}
            className="brand-bg inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {testing
              ? locale === "bn" ? "পরীক্ষা চলছে..." : "Sending..."
              : locale === "bn" ? "টেস্ট অ্যালার্ট পাঠান" : "Send Test Alert"}
          </button>
        </div>

        {testMsg && (
          <p role="status" className="mt-3 rounded-xl bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
            {testMsg}
          </p>
        )}

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {channelItems.map((ch) => (
            <div key={ch.name} className="surface-subtle flex items-start gap-2.5 rounded-xl p-3 text-xs">
              {ch.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : (
                <XCircle className="text-muted mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="font-bold">{ch.name}</p>
                <p className="text-muted break-all font-mono text-[10px]">
                  {ch.ok ? "Active" : `Set ${ch.env}`}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* One-Click Browser Bookmarklet */}
      <section className="app-card rounded-2xl p-5 sm:p-6">
        <h3 className="font-display flex items-center gap-2 text-lg font-bold">
          <BookmarkPlus className="brand-text h-5 w-5" aria-hidden="true" />
          {locale === "bn"
            ? "১-ক্লিক ব্রাউজার বুকমার্কলেট (ফেসবুক/ইউটিউব/যেকোনো সাইট থেকে রিপোর্ট)"
            : "1-Click Browser Bookmarklet (Report From Any Website)"}
        </h3>
        <p className="text-muted mt-1 text-xs sm:text-sm">
          {locale === "bn"
            ? "ফেসবুক, ইউটিউব, এক্স, টিকটক বা যেকোনো নিউজ সাইটে আপত্তিকর পোস্ট দেখলে সিলেক্ট করে এই বুকমার্কলেটে ক্লিক করলেই লিংক ও লেখা সরাসরি রিপোর্ট ফর্মে চলে যাবে।"
            : "Drag the button below to your browser bookmarks bar. Select text on Facebook, YouTube, X, or any site and click it to report straight to Admin."}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href={bookmarkletHref}
            onClick={(e) => e.preventDefault()}
            className="brand-bg inline-flex min-h-10 cursor-grab items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold shadow-xs"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Report to CHT Scanner</span>
          </a>
          <button
            type="button"
            onClick={() => copy(bookmarkletHref, "bm")}
            className="surface-subtle inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
          >
            <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
            {copied === "bm" ? "Copied JS!" : "Copy Bookmarklet URL"}
          </button>
        </div>
      </section>

      {/* Google Alerts RSS Queries */}
      <section className="app-card rounded-2xl p-5 sm:p-6">
        <h3 className="font-display text-lg font-bold">
          {locale === "bn"
            ? "Google Alerts RSS কুয়েরি (ফ্রি অটো-মনিটরিং)"
            : "Ready-to-Use Google Alerts RSS Queries"}
        </h3>
        <p className="text-muted mt-1 text-xs sm:text-sm">
          {locale === "bn"
            ? "google.com/alerts-এ নিচের কুয়েরিগুলো দিয়ে ‘Deliver to: RSS feed’ চালু করুন এবং RSS লিংকটি ‘RSS Watchlist’ ট্যাবে যুক্ত করুন।"
            : "Create alerts at google.com/alerts with Deliver to → RSS feed, then paste each RSS URL into the RSS Watchlist tab."}
        </p>
        <div className="mt-4 space-y-2.5">
          {GOOGLE_ALERT_QUERIES.map((q, i) => (
            <div key={i} className="surface-subtle flex flex-wrap items-center justify-between gap-2 rounded-xl p-3 text-xs">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{q.label}</p>
                <p className="text-muted mt-0.5 break-all font-mono text-[11px]">{q.query}</p>
              </div>
              <button
                type="button"
                onClick={() => copy(q.query, `ga-${i}`)}
                className="brand-bg shrink-0 rounded-lg px-3 py-1.5 font-bold"
              >
                {copied === `ga-${i}` ? "Copied" : "Copy"}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Inbound Webhook API */}
      <section className="app-card rounded-2xl p-5 sm:p-6">
        <h3 className="font-display flex items-center gap-2 text-lg font-bold">
          <Webhook className="brand-text h-5 w-5" aria-hidden="true" />
          {locale === "bn"
            ? "বাহ্যিক ওয়াচার / বট / n8n / Zapier ইনবাউন্ড API"
            : "Inbound Webhook API (/api/alerts/ingest)"}
        </h3>
        <p className="text-muted mt-1 text-xs sm:text-sm">
          {locale === "bn"
            ? "নোট: Facebook/TikTok-এর বন্ধ API-এর কারণে কোনো ওয়েবসাইট সরাসরি প্রাইভেট গ্রুপ স্ক্র্যাপ করতে পারে না। তবে RSSHub, Google Alerts, n8n/Zapier/IFTTT, Telegram ফরওয়ার্ড বট, PWA শেয়ার ও বুকমার্কলেট দিয়ে এই এন্ডপয়েন্টে স্বয়ংক্রিয়ভাবে তথ্য পাঠাতে পারবেন।"
            : "Note: Closed platforms like Facebook/TikTok block automated scraping. Connect RSSHub, Google Alerts bridges, n8n/Zapier/IFTTT, Telegram bots, or volunteer bookmarklets to this authenticated endpoint."}
        </p>
        <div className="relative mt-3">
          <pre className="surface-subtle overflow-x-auto rounded-xl p-4 font-mono text-[11px] leading-relaxed">
            {curlSnippet}
          </pre>
          <button
            type="button"
            onClick={() => copy(curlSnippet, "curl")}
            className="brand-bg absolute top-2.5 right-2.5 rounded-lg px-2.5 py-1 text-[11px] font-bold"
          >
            {copied === "curl" ? "Copied" : "Copy cURL"}
          </button>
        </div>
      </section>
    </div>
  );
}
