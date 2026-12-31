import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createAndDispatchAlert } from "@/lib/admin-alerts";
import { verifyEditorialRequest } from "@/lib/auth";
import { analyzeClaimContent } from "@/lib/hate-disinfo-detector";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";
import { alertIngestSchema } from "@/lib/validation";

function timingSafeMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Inbound Webhook Ingestion Endpoint for Automated Online/Social Monitoring.
 *
 * Allows Google Alerts bridges, RSSHub, n8n, Zapier, IFTTT, Telegram bots,
 * or browser monitoring scripts to push suspected CHT anti-Indigenous hate speech,
 * propaganda, misinformation, disinformation, or malinformation straight to Admin.
 *
 * Auth: `Authorization: Bearer <ALERT_INGEST_SECRET>` OR authenticated Admin Firebase token.
 */
export async function POST(request: Request) {
  const ip = getClientIpFromHeaders(request.headers);
  const rl = checkRateLimit(`ingest:${ip}`, 30, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  const authHeader = request.headers.get("authorization") || "";
  const ingestSecret = process.env.ALERT_INGEST_SECRET?.trim() || "";
  let authorized = false;

  if (ingestSecret && authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token && timingSafeMatch(token, ingestSecret)) {
      authorized = true;
    }
  }
  if (!authorized && (await verifyEditorialRequest(request))) {
    authorized = true;
  }

  if (!authorized) {
    return NextResponse.json(
      {
        error:
          "Unauthorized. Provide Authorization: Bearer <ALERT_INGEST_SECRET> or sign in as an editorial admin.",
      },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = alertIngestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const items = "items" in parsed.data ? parsed.data.items : [parsed.data];
  const results = [];
  let alertsCreated = 0;

  for (const item of items) {
    const combined = `${item.title} ${item.text || ""}`.trim();
    const analysis = analyzeClaimContent(combined, { url: item.url || null });

    // Ingested webhook items always alert when riskScore >= 12 OR CHT target matched,
    // so external watchers never silently drop a relevant tip.
    const shouldAlert =
      analysis.requiresAutoAlert ||
      analysis.riskScore >= 12 ||
      analysis.matchedTargets.length > 0;

    if (!shouldAlert) {
      results.push({
        title: item.title,
        alerted: false,
        riskScore: analysis.riskScore,
        reason: "Below threshold (no CHT or risk signals matched).",
      });
      continue;
    }

    const delivery = await createAndDispatchAlert({
      sourceType: "webhook_ingest",
      sourceLabel: item.sourceLabel || `Automated Watcher (${item.platform || "online"})`,
      title: item.title,
      excerpt: item.text || item.title,
      url: item.url || null,
      platform: item.platform || "social_media",
      districts: analysis.matchedDistricts,
      matchedTargets: analysis.matchedTargets,
      matchedTerms: analysis.matchedSignals.map((s) => s.term),
      manipulationTactics: analysis.manipulationTactics,
      riskScore: analysis.riskScore,
      alertLevel: analysis.alertLevel === "none" ? "low" : analysis.alertLevel,
      disorderType: analysis.disorderType,
      reasonsBn: analysis.reasonsBn,
      reasonsEn: analysis.reasonsEn,
    });

    if (!delivery.deduplicated) alertsCreated += 1;
    results.push({
      title: item.title,
      alerted: true,
      deduplicated: delivery.deduplicated,
      alertId: delivery.alertId,
      riskScore: analysis.riskScore,
      alertLevel: analysis.alertLevel,
      disorderType: analysis.disorderType,
      delivered: delivery.delivered,
    });
  }

  return NextResponse.json(
    {
      ok: true,
      processed: items.length,
      alertsCreated,
      results,
    },
    { status: 201 }
  );
}
