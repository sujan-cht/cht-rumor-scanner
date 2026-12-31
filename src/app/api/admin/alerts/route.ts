import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase-admin";
import { listAdminAlerts } from "@/lib/firestore-data";
import { stripHtmlToText } from "@/lib/sanitize";
import { alertUpdateSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "all";
  const severity = searchParams.get("severity") || "all";

  const [all, filtered] = await Promise.all([
    listAdminAlerts({ limit: 300 }),
    listAdminAlerts({ status, severity, limit: 120 }),
  ]);

  const unreadCount = all.filter((a) => a.status === "unread").length;
  const criticalUnread = all.filter(
    (a) => a.status === "unread" && a.alertLevel === "critical"
  ).length;

  return NextResponse.json({
    items: filtered,
    counts: {
      total: all.length,
      unread: unreadCount,
      criticalUnread,
    },
  });
}

export async function PATCH(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = alertUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload.", issues: parsed.error.issues }, { status: 400 });
  }

  const db = getAdminDb();
  const now = new Date().toISOString();

  if (parsed.data.action === "mark_all_read") {
    const unreadSnap = await db.collection("admin_alerts").where("status", "==", "unread").get();
    const batch = db.batch();
    unreadSnap.docs.forEach((doc) => {
      batch.set(doc.ref, { status: "read", updatedAt: now }, { merge: true });
    });
    await batch.commit();
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "ALERTS_MARKED_ALL_READ",
      entityType: "admin_alert",
      entityId: "batch",
      details: { count: unreadSnap.size },
    });
    return NextResponse.json({ ok: true, updated: unreadSnap.size });
  }

  if (!parsed.data.id) {
    return NextResponse.json({ error: "Missing alert id." }, { status: 400 });
  }

  const ref = db.collection("admin_alerts").doc(parsed.data.id);
  const snap = await ref.get();
  if (!snap.exists) {
    return NextResponse.json({ error: "Alert not found." }, { status: 404 });
  }
  const existing = snap.data() as Record<string, unknown>;

  if (parsed.data.action === "promote_triage") {
    const triageId = crypto.randomUUID();
    const trackingCode = `CHT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    let districts: string[] = [];
    try {
      districts = JSON.parse(String(existing.districtsJson || "[]")) as string[];
    } catch {
      districts = [];
    }

    await db.collection("triage_submissions").doc(triageId).set({
      id: triageId,
      trackingCode,
      sourceType: String(existing.sourceType || "auto_alert"),
      claimText: stripHtmlToText(
        `${existing.title || ""}\n${existing.excerpt || ""}`.trim(),
        3000
      ),
      suspectUrl: existing.url || null,
      district: districts[0] || "all_cht",
      platform: String(existing.platform || "other"),
      submitterNote: stripHtmlToText(
        `Promoted from Auto-Alert Inbox (${existing.sourceLabel || "monitor"}, risk ${existing.riskScore || 0}/100, type: ${existing.disorderType || "unknown"}).`,
        1500
      ),
      contactOptional: null,
      attachmentPath: null,
      attachmentSha256: null,
      attachmentPhash: null,
      attachmentMime: null,
      status: "investigating",
      assignedToUserId: auth.user.id,
      linkedFactCheckId: null,
      reviewNote: null,
      ipHash: null,
      riskScore: Number(existing.riskScore || 0),
      alertLevel: String(existing.alertLevel || "medium"),
      disorderType: String(existing.disorderType || "none"),
      autoAlerted: true,
      createdAt: now,
      updatedAt: now,
    });

    await ref.set(
      { status: "promoted", linkedTriageId: triageId, updatedAt: now },
      { merge: true }
    );

    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "ALERT_PROMOTED_TO_TRIAGE",
      entityType: "admin_alert",
      entityId: parsed.data.id,
      details: { triageId, trackingCode },
    });

    return NextResponse.json({ ok: true, triageId, trackingCode });
  }

  const nextStatus =
    parsed.data.action === "mark_reviewing"
      ? "reviewing"
      : parsed.data.action === "dismiss"
      ? "dismissed"
      : "read";

  await ref.set(
    {
      status: nextStatus,
      ...(parsed.data.reviewNote !== undefined
        ? { reviewNote: stripHtmlToText(parsed.data.reviewNote, 1000) }
        : {}),
      updatedAt: now,
    },
    { merge: true }
  );

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "ALERT_STATUS_UPDATED",
    entityType: "admin_alert",
    entityId: parsed.data.id,
    details: { status: nextStatus },
  });

  return NextResponse.json({ ok: true, status: nextStatus });
}

export async function DELETE(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing alert id." }, { status: 400 });

  await getAdminDb().collection("admin_alerts").doc(id).delete();
  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "ALERT_DELETED",
    entityType: "admin_alert",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
