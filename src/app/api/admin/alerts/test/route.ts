import { NextResponse } from "next/server";
import { createAndDispatchAlert, getAlertChannelsStatus } from "@/lib/admin-alerts";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";

export async function GET(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  return NextResponse.json({
    channels: getAlertChannelsStatus(),
    siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/+$/, ""),
  });
}

export async function POST(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const result = await createAndDispatchAlert({
    sourceType: "system_test",
    sourceLabel: "Admin Channel Self-Test",
    title: "[TEST] সিএইচটি রিউমার স্ক্যানার অ্যালার্ট সিস্টেম পরীক্ষা",
    excerpt:
      "This is a manual test alert triggered from the Admin Automation tab to confirm Firestore Inbox, Telegram, Webhook, and Email alert delivery.",
    platform: "system",
    districts: ["all_cht"],
    matchedTargets: ["CHT Test"],
    manipulationTactics: [],
    riskScore: 55,
    alertLevel: "high",
    disorderType: "none",
    reasonsBn: ["অ্যাডমিন প্যানেল থেকে প্রেরিত পরীক্ষামূলক সতর্কতা।"],
    reasonsEn: ["Manual diagnostic alert dispatched from Admin Automation tab."],
    forceNew: true,
  });

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "ALERT_TEST_DISPATCHED",
    entityType: "admin_alert",
    entityId: result.alertId,
    details: { delivered: result.delivered, errors: result.errors },
  });

  return NextResponse.json({ ok: true, result });
}
