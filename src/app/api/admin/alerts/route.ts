import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { getAdminDb, hasAdminCredentials } from "@/lib/firebase-admin";
import { listAdminAlerts } from "@/lib/firestore-data";
import {
  deleteLocalEntityPermanently,
  mutateLocalStore,
  trashLocalEntity,
} from "@/lib/local-store";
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

  const now = new Date().toISOString();
  const useFirestore = hasAdminCredentials();

  if (parsed.data.action === "mark_all_read") {
    let updated = 0;
    if (useFirestore) {
      const db = getAdminDb();
      const unreadSnap = await db.collection("admin_alerts").where("status", "==", "unread").get();
      const batch = db.batch();
      unreadSnap.docs.forEach((doc) => {
        batch.set(doc.ref, { status: "read", updatedAt: now }, { merge: true });
      });
      await batch.commit();
      updated = unreadSnap.size;
    } else {
      updated = mutateLocalStore((store) => {
        let count = 0;
        for (const a of store.adminAlerts) {
          if (a.status === "unread") {
            a.status = "read";
            a.updatedAt = now;
            count += 1;
          }
        }
        return count;
      });
    }
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "ALERTS_MARKED_ALL_READ",
      entityType: "admin_alert",
      entityId: "batch",
      details: { count: updated },
    });
    return NextResponse.json({ ok: true, updated });
  }

  if (!parsed.data.id) {
    return NextResponse.json({ error: "Missing alert id." }, { status: 400 });
  }

  let existing: Record<string, unknown> | null = null;
  if (useFirestore) {
    const snap = await getAdminDb().collection("admin_alerts").doc(parsed.data.id).get();
    if (snap.exists) existing = snap.data() as Record<string, unknown>;
  } else {
    existing = mutateLocalStore((store) => {
      const found = store.adminAlerts.find((a) => a.id === parsed.data.id);
      return found ? ({ ...found } as unknown as Record<string, unknown>) : null;
    });
  }
  if (!existing) {
    return NextResponse.json({ error: "Alert not found." }, { status: 404 });
  }

  if (parsed.data.action === "promote_triage") {
    const triageId = crypto.randomUUID();
    const trackingCode = `CHT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    let districts: string[] = [];
    try {
      districts = JSON.parse(String(existing.districtsJson || "[]")) as string[];
    } catch {
      districts = [];
    }

    const triageDoc = {
      id: triageId,
      trackingCode,
      sourceType: String(existing.sourceType || "auto_alert"),
      claimText: stripHtmlToText(
        `${existing.title || ""}\n${existing.excerpt || ""}`.trim(),
        3000
      ),
      suspectUrl: existing.url ? String(existing.url) : null,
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
    };

    if (useFirestore) {
      const db = getAdminDb();
      await db.collection("triage_submissions").doc(triageId).set(triageDoc);
      await db.collection("admin_alerts").doc(parsed.data.id).set(
        { status: "promoted", linkedTriageId: triageId, updatedAt: now },
        { merge: true }
      );
    } else {
      mutateLocalStore((store) => {
        store.triageSubmissions.unshift(triageDoc);
        const idx = store.adminAlerts.findIndex((a) => a.id === parsed.data.id);
        if (idx !== -1) {
          store.adminAlerts[idx] = {
            ...store.adminAlerts[idx],
            status: "promoted",
            linkedTriageId: triageId,
            updatedAt: now,
          };
        }
      });
    }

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

  if (useFirestore) {
    await getAdminDb().collection("admin_alerts").doc(parsed.data.id).set(
      {
        status: nextStatus,
        ...(parsed.data.reviewNote !== undefined
          ? { reviewNote: stripHtmlToText(parsed.data.reviewNote, 1000) }
          : {}),
        updatedAt: now,
      },
      { merge: true }
    );
  } else {
    mutateLocalStore((store) => {
      const idx = store.adminAlerts.findIndex((a) => a.id === parsed.data.id);
      if (idx !== -1) {
        store.adminAlerts[idx] = {
          ...store.adminAlerts[idx],
          status: nextStatus,
          ...(parsed.data.reviewNote !== undefined
            ? { reviewNote: stripHtmlToText(parsed.data.reviewNote, 1000) }
            : {}),
          updatedAt: now,
        };
      }
    });
  }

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
  const permanent = searchParams.get("permanent") === "true";
  if (!id) return NextResponse.json({ error: "Missing alert id." }, { status: 400 });

  if (hasAdminCredentials()) {
    const ref = getAdminDb().collection("admin_alerts").doc(id);
    const snap = await ref.get();
    if (!snap.exists) return NextResponse.json({ error: "Alert not found." }, { status: 404 });
    if (permanent) {
      await ref.delete();
      await writeAuditLog({
        userId: auth.user.id,
        userEmail: auth.user.email,
        action: "ALERT_PERMANENTLY_DELETED",
        entityType: "admin_alert",
        entityId: id,
      });
      return NextResponse.json({ ok: true, deleted: true });
    }
    const existing = snap.data() as { status?: string; previousStatus?: string };
    const previousStatus = existing.status === "trashed" ? existing.previousStatus || "unread" : existing.status || "unread";
    const now = new Date().toISOString();
    await ref.set(
      { status: "trashed", previousStatus, deletedAt: now, deletedBy: auth.user.email, updatedAt: now },
      { merge: true }
    );
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "ALERT_MOVED_TO_TRASH",
      entityType: "admin_alert",
      entityId: id,
      details: { previousStatus },
    });
    return NextResponse.json({ ok: true, status: "trashed", previousStatus });
  }

  if (permanent) {
    const res = deleteLocalEntityPermanently("admin_alert", id);
    if (!res.ok) return NextResponse.json({ error: "Alert not found." }, { status: 404 });
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "ALERT_PERMANENTLY_DELETED",
      entityType: "admin_alert",
      entityId: id,
    });
    return NextResponse.json({ ok: true, deleted: true });
  }

  const res = trashLocalEntity("admin_alert", id, auth.user.email);
  if (!res.ok) return NextResponse.json({ error: "Alert not found." }, { status: 404 });
  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "ALERT_MOVED_TO_TRASH",
    entityType: "admin_alert",
    entityId: id,
    details: { previousStatus: res.previousStatus },
  });
  return NextResponse.json({ ok: true, status: "trashed", previousStatus: res.previousStatus });
}
