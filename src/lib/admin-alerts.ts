/**
 * Automated Admin Alert creation, deduplication, and multi-channel dispatch.
 *
 * Always stores alerts inside Cloud Firestore (`admin_alerts`) so the Admin Inbox
 * receives every flagged item immediately. Optionally dispatches real-time alerts to
 * Telegram Bot, Discord/Slack/Generic Webhook, and Resend Email when configured via env vars.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getAdminDb, hasAdminCredentials } from "./firebase-admin";
import type { AlertLevel, DisorderType } from "./hate-disinfo-detector";
import { stripHtmlToText } from "./sanitize";
import { validatePublicUrl } from "./ssrf";

export interface AlertDispatchInput {
  sourceType: "rss_feed" | "public_tip" | "webhook_ingest" | "bookmarklet" | "pwa_share" | "url_scanner" | "system_test";
  sourceLabel: string;
  title: string;
  excerpt: string;
  url?: string | null;
  platform?: string;
  districts?: string[];
  matchedTargets?: string[];
  matchedTerms?: string[];
  manipulationTactics?: string[];
  riskScore: number;
  alertLevel: AlertLevel;
  disorderType: DisorderType;
  reasonsBn?: string[];
  reasonsEn?: string[];
  linkedTriageId?: string | null;
  linkedFeedHitId?: string | null;
  forceNew?: boolean;
}

export interface ChannelStatus {
  firestore: boolean;
  telegram: boolean;
  webhook: boolean;
  email: boolean;
  ingestSecretConfigured: boolean;
  cronSecretConfigured: boolean;
}

export interface AlertDeliveryResult {
  alertId: string;
  deduplicated: boolean;
  delivered: {
    firestore: boolean;
    telegram: boolean;
    webhook: boolean;
    email: boolean;
  };
  errors: string[];
}

export function getAlertChannelsStatus(): ChannelStatus {
  return {
    firestore: true,
    telegram: Boolean(
      process.env.TELEGRAM_BOT_TOKEN?.trim() &&
        process.env.TELEGRAM_ADMIN_CHAT_ID?.trim()
    ),
    webhook: Boolean(process.env.ADMIN_ALERT_WEBHOOK_URL?.trim()),
    email: Boolean(
      process.env.RESEND_API_KEY?.trim() &&
        process.env.ADMIN_ALERT_EMAIL?.trim()
    ),
    ingestSecretConfigured: Boolean(process.env.ALERT_INGEST_SECRET?.trim()),
    cronSecretConfigured: Boolean(process.env.SCAN_CRON_SECRET?.trim()),
  };
}

function buildAdminLink(): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  return `${base}/admin?tab=alerts`;
}

async function sendTelegramAlert(alert: AlertDispatchInput, alertId: string): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
  if (!token || !chatId) return { ok: false };

  const text = [
    `🚨 CHT Rumor Scanner Alert [${alert.alertLevel.toUpperCase()} • ${alert.riskScore}/100]`,
    `ধরন: ${alert.disorderType} | উৎস: ${alert.sourceLabel}`,
    `শিরোনাম: ${alert.title.slice(0, 220)}`,
    alert.matchedTargets?.length ? `লক্ষ্য/অঞ্চল: ${alert.matchedTargets.slice(0, 5).join(", ")}` : "",
    alert.url ? `লিংক: ${alert.url}` : "",
    `যাচাই করুন: ${buildAdminLink()}`,
    `ID: ${alertId.slice(0, 12)}`,
    "(স্বয়ংক্রিয় সতর্কতা — কেবল মানবিক যাচাইয়ের জন্য)",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(7_000),
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
      }),
    });
    if (!res.ok) return { ok: false, error: `Telegram HTTP ${res.status}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Telegram dispatch failed" };
  }
}

async function sendWebhookAlert(alert: AlertDispatchInput, alertId: string): Promise<{ ok: boolean; error?: string }> {
  const webhookUrl = process.env.ADMIN_ALERT_WEBHOOK_URL?.trim();
  if (!webhookUrl) return { ok: false };

  const check = await validatePublicUrl(webhookUrl);
  if (!check.safe) {
    return { ok: false, error: `Webhook URL blocked by SSRF guard: ${check.reason}` };
  }

  const isDiscord = /discord(?:app)?\.com\/api\/webhooks/i.test(webhookUrl);
  const adminLink = buildAdminLink();
  const payload = isDiscord
    ? {
        content: `🚨 **[${alert.alertLevel.toUpperCase()} ${alert.riskScore}/100]** Flagged for Human Review (${alert.disorderType})`,
        embeds: [
          {
            title: alert.title.slice(0, 240),
            description: alert.excerpt.slice(0, 600),
            color: alert.alertLevel === "critical" ? 0xb91c1c : 0xd97706,
            fields: [
              { name: "Source", value: alert.sourceLabel, inline: true },
              { name: "Targets / Districts", value: (alert.matchedTargets?.slice(0, 5).join(", ") || "CHT"), inline: true },
              { name: "Review Queue", value: adminLink, inline: false },
            ],
          },
        ],
      }
    : {
        event: "cht_rumor_scanner_alert",
        alertId,
        alertLevel: alert.alertLevel,
        riskScore: alert.riskScore,
        disorderType: alert.disorderType,
        sourceType: alert.sourceType,
        sourceLabel: alert.sourceLabel,
        title: alert.title,
        excerpt: alert.excerpt,
        url: alert.url || null,
        platform: alert.platform || "unknown",
        districts: alert.districts || [],
        matchedTargets: alert.matchedTargets || [],
        manipulationTactics: alert.manipulationTactics || [],
        reviewUrl: adminLink,
        notice: "Flagged for human verification only — never auto-published.",
        text: `[${alert.alertLevel.toUpperCase()} ${alert.riskScore}/100] ${alert.title} — ${adminLink}`,
      };

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(7_000),
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { ok: false, error: `Webhook HTTP ${res.status}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Webhook dispatch failed" };
  }
}

async function sendEmailAlert(alert: AlertDispatchInput, alertId: string): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const to = process.env.ADMIN_ALERT_EMAIL?.trim();
  const from = process.env.ADMIN_ALERT_FROM?.trim() || "alerts@resend.dev";
  if (!apiKey || !to) return { ok: false };

  const adminLink = buildAdminLink();
  const subject = `[CHT Scanner ${alert.alertLevel.toUpperCase()} ${alert.riskScore}/100] ${alert.title.slice(0, 90)}`;
  const textBody = [
    `CHT Rumor Scanner — Automated Verification Alert`,
    `Level: ${alert.alertLevel.toUpperCase()} (${alert.riskScore}/100)`,
    `Disorder Type: ${alert.disorderType}`,
    `Source: ${alert.sourceLabel}`,
    `Title: ${alert.title}`,
    `Excerpt: ${alert.excerpt}`,
    alert.url ? `URL: ${alert.url}` : "",
    alert.matchedTargets?.length ? `Targets: ${alert.matchedTargets.join(", ")}` : "",
    alert.reasonsEn?.length ? `Reasons: ${alert.reasonsEn.join(" | ")}` : "",
    `Review in Admin Desk: ${adminLink}`,
    `Alert ID: ${alertId}`,
    ``,
    `Editorial Safeguard: Flagged strictly for human review.`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(7_000),
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        text: textBody,
      }),
    });
    if (!res.ok) return { ok: false, error: `Email HTTP ${res.status}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Email dispatch failed" };
  }
}

export async function createAndDispatchAlert(
  input: AlertDispatchInput
): Promise<AlertDeliveryResult> {
  const cleanTitle = stripHtmlToText(input.title, 320);
  const cleanExcerpt = stripHtmlToText(input.excerpt, 1200);
  const hashSeed = `${input.sourceType}|${(input.url || "").trim()}|${cleanTitle.toLowerCase().slice(0, 140)}`;
  const contentHash = crypto.createHash("sha256").update(hashSeed).digest("hex").slice(0, 32);
  const alertId = input.forceNew ? `test-${crypto.randomUUID().slice(0, 12)}` : `alert-${contentHash}`;

  const useFirestore = hasAdminCredentials();
  const db = useFirestore ? getAdminDb() : null;
  const docRef = db ? db.collection("admin_alerts").doc(alertId) : null;

  if (!input.forceNew && docRef) {
    const existing = await docRef.get();
    if (existing.exists) {
      return {
        alertId,
        deduplicated: true,
        delivered: { firestore: true, telegram: false, webhook: false, email: false },
        errors: [],
      };
    }
  }

  const now = new Date().toISOString();
  const status = getAlertChannelsStatus();
  const errors: string[] = [];
  let telegramOk = false;
  let webhookOk = false;
  let emailOk = false;

  // Dispatch external notifications in parallel if configured
  const noopResult: { ok: boolean; error?: string } = { ok: false };
  const [tgRes, whRes, emRes] = await Promise.all([
    status.telegram ? sendTelegramAlert({ ...input, title: cleanTitle, excerpt: cleanExcerpt }, alertId) : Promise.resolve(noopResult),
    status.webhook ? sendWebhookAlert({ ...input, title: cleanTitle, excerpt: cleanExcerpt }, alertId) : Promise.resolve(noopResult),
    status.email ? sendEmailAlert({ ...input, title: cleanTitle, excerpt: cleanExcerpt }, alertId) : Promise.resolve(noopResult),
  ]);

  telegramOk = tgRes.ok;
  if (tgRes.error) errors.push(tgRes.error);
  webhookOk = whRes.ok;
  if (whRes.error) errors.push(whRes.error);
  emailOk = emRes.ok;
  if (emRes.error) errors.push(emRes.error);

  const deliveredChannels = [useFirestore ? "firestore" : "local_inbox"];
  if (telegramOk) deliveredChannels.push("telegram");
  if (webhookOk) deliveredChannels.push("webhook");
  if (emailOk) deliveredChannels.push("email");

  const record = {
    id: alertId,
    contentHash,
    sourceType: input.sourceType,
    sourceLabel: stripHtmlToText(input.sourceLabel, 140),
    title: cleanTitle,
    excerpt: cleanExcerpt,
    url: input.url || null,
    platform: input.platform || "online",
    districtsJson: JSON.stringify(input.districts || []),
    matchedTargetsJson: JSON.stringify(input.matchedTargets || []),
    matchedTermsJson: JSON.stringify((input.matchedTerms || []).slice(0, 20)),
    manipulationTacticsJson: JSON.stringify(input.manipulationTactics || []),
    reasonsBnJson: JSON.stringify(input.reasonsBn || []),
    reasonsEnJson: JSON.stringify(input.reasonsEn || []),
    riskScore: input.riskScore,
    alertLevel: input.alertLevel,
    disorderType: input.disorderType,
    linkedTriageId: input.linkedTriageId || null,
    linkedFeedHitId: input.linkedFeedHitId || null,
    deliveredChannelsJson: JSON.stringify(deliveredChannels),
    deliveryErrorsJson: JSON.stringify(errors),
    status: "unread",
    reviewNote: null,
    createdAt: now,
    updatedAt: now,
  };

  if (docRef) {
    await docRef.set(record);
  } else {
    try {
      const dataDir = path.join(process.cwd(), "data");
      fs.mkdirSync(dataDir, { recursive: true });
      const file = path.join(dataDir, "cpanel-alerts.json");
      const current = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as Array<Record<string, unknown>>) : [];
      if (input.forceNew || !current.some((x) => x.id === alertId)) {
        current.unshift(record);
        fs.writeFileSync(file, JSON.stringify(current.slice(0, 300), null, 2), "utf8");
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "Local alert write failed");
    }
  }

  return {
    alertId,
    deduplicated: false,
    delivered: {
      firestore: Boolean(docRef),
      telegram: telegramOk,
      webhook: webhookOk,
      email: emailOk,
    },
    errors,
  };
}
