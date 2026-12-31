import { NextResponse } from "next/server";
import { z } from "zod";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { getAdminDb, hasAdminCredentials } from "@/lib/firebase-admin";
import {
  listAdminAlerts,
  listFactChecks,
  listFactFiles,
  listFeedHits,
  listTriageSubmissions,
} from "@/lib/firestore-data";
import {
  deleteLocalEntityPermanently,
  emptyLocalTrash,
  getDefaultRestoredStatus,
  listLocalTrashItems,
  restoreLocalEntity,
  trashLocalEntity,
} from "@/lib/local-store";
import type { TrashEntityType, TrashItemSummary } from "@/lib/types";

const entityTypeSchema = z.enum([
  "fact_check",
  "fact_file",
  "triage_submission",
  "admin_alert",
  "feed_hit",
]);

const trashActionSchema = z.object({
  action: z.enum(["trash", "restore", "delete_permanent", "empty_trash"]),
  entityType: entityTypeSchema.optional(),
  id: z.string().min(1).max(200).optional(),
});

function getFirestoreCollection(entityType: TrashEntityType): string {
  switch (entityType) {
    case "fact_check":
      return "fact_checks";
    case "fact_file":
      return "fact_files";
    case "triage_submission":
      return "triage_submissions";
    case "admin_alert":
      return "admin_alerts";
    case "feed_hit":
      return "feed_hits";
  }
}

async function listAllTrashItems(): Promise<TrashItemSummary[]> {
  if (!hasAdminCredentials()) {
    return listLocalTrashItems();
  }

  const [fcs, ffs, trs, als, fhs] = await Promise.all([
    listFactChecks({ includeDrafts: true, onlyTrashed: true, includeDemo: true }),
    listFactFiles(true, { onlyTrashed: true }),
    listTriageSubmissions("all", { onlyTrashed: true }),
    listAdminAlerts({ status: "all", onlyTrashed: true, limit: 300 }),
    listFeedHits(300, { onlyTrashed: true }),
  ]);

  const out: TrashItemSummary[] = [];
  for (const r of fcs) {
    out.push({
      id: r.id,
      entityType: "fact_check",
      titleBn: r.titleBn,
      titleEn: r.titleEn,
      previousStatus: r.previousStatus || "published",
      deletedAt: r.deletedAt || r.updatedAt,
      deletedBy: r.deletedBy || null,
      slug: r.slug,
    });
  }
  for (const r of ffs) {
    out.push({
      id: r.id,
      entityType: "fact_file",
      titleBn: r.titleBn,
      titleEn: r.titleEn,
      previousStatus: r.previousStatus || "published",
      deletedAt: r.deletedAt || r.updatedAt,
      deletedBy: r.deletedBy || null,
      slug: r.slug,
    });
  }
  for (const r of trs) {
    out.push({
      id: r.id,
      entityType: "triage_submission",
      titleBn: `[${r.trackingCode}] ${r.claimText.slice(0, 90)}`,
      titleEn: `[${r.trackingCode}] ${r.claimText.slice(0, 90)}`,
      previousStatus: r.previousStatus || "new",
      deletedAt: r.deletedAt || r.updatedAt,
      deletedBy: r.deletedBy || null,
    });
  }
  for (const r of als) {
    out.push({
      id: r.id,
      entityType: "admin_alert",
      titleBn: r.title,
      titleEn: r.title,
      previousStatus: r.previousStatus || "unread",
      deletedAt: r.deletedAt || r.updatedAt,
      deletedBy: r.deletedBy || null,
    });
  }
  for (const r of fhs) {
    out.push({
      id: r.id,
      entityType: "feed_hit",
      titleBn: r.title,
      titleEn: r.title,
      previousStatus: r.previousStatus || "new",
      deletedAt: r.deletedAt || r.createdAt,
      deletedBy: r.deletedBy || null,
    });
  }

  return out.sort((a, b) => (b.deletedAt || "").localeCompare(a.deletedAt || ""));
}

export async function GET(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const items = await listAllTrashItems();
  const byType: Record<string, number> = {};
  for (const item of items) {
    byType[item.entityType] = (byType[item.entityType] ?? 0) + 1;
  }

  return NextResponse.json({
    items,
    counts: {
      total: items.length,
      byType,
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = trashActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid trash action.", issues: parsed.error.issues }, { status: 400 });
  }

  const { action, entityType, id } = parsed.data;
  const now = new Date().toISOString();

  if (action === "empty_trash") {
    let deletedCount = 0;
    if (!hasAdminCredentials()) {
      deletedCount = emptyLocalTrash(entityType);
    } else {
      const db = getAdminDb();
      const targetTypes: TrashEntityType[] = entityType
        ? [entityType]
        : ["fact_check", "fact_file", "triage_submission", "admin_alert", "feed_hit"];
      for (const et of targetTypes) {
        const col = getFirestoreCollection(et);
        const snap = await db.collection(col).where("status", "==", "trashed").get();
        if (snap.empty) continue;
        const batch = db.batch();
        snap.docs.forEach((doc) => batch.delete(doc.ref));
        await batch.commit();
        deletedCount += snap.size;
      }
    }
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "TRASH_EMPTIED",
      entityType: entityType || "all",
      entityId: "batch",
      details: { deletedCount },
    });
    return NextResponse.json({ ok: true, deletedCount });
  }

  if (!entityType || !id) {
    return NextResponse.json({ error: "Both entityType and id are required." }, { status: 400 });
  }

  if (!hasAdminCredentials()) {
    if (action === "trash") {
      const res = trashLocalEntity(entityType, id, auth.user.email);
      if (!res.ok) return NextResponse.json({ error: "Item not found." }, { status: 404 });
      await writeAuditLog({
        userId: auth.user.id,
        userEmail: auth.user.email,
        action: "ITEM_MOVED_TO_TRASH",
        entityType,
        entityId: res.resolvedId || id,
        details: { previousStatus: res.previousStatus },
      });
      return NextResponse.json({ ok: true, status: "trashed", previousStatus: res.previousStatus });
    }
    if (action === "restore") {
      const res = restoreLocalEntity(entityType, id);
      if (!res.ok) return NextResponse.json({ error: "Item not found in trash." }, { status: 404 });
      await writeAuditLog({
        userId: auth.user.id,
        userEmail: auth.user.email,
        action: "ITEM_RESTORED_FROM_TRASH",
        entityType,
        entityId: res.resolvedId || id,
        details: { restoredStatus: res.restoredStatus },
      });
      return NextResponse.json({ ok: true, status: res.restoredStatus });
    }
    const res = deleteLocalEntityPermanently(entityType, id);
    if (!res.ok) return NextResponse.json({ error: "Item not found." }, { status: 404 });
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "ITEM_PERMANENTLY_DELETED",
      entityType,
      entityId: res.resolvedId || id,
    });
    return NextResponse.json({ ok: true, deleted: true });
  }

  const db = getAdminDb();
  const col = getFirestoreCollection(entityType);
  const ref = db.collection(col).doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }
  const existing = snap.data() as { status?: string; previousStatus?: string };

  if (action === "trash") {
    const previousStatus =
      existing.status === "trashed"
        ? existing.previousStatus || getDefaultRestoredStatus(entityType)
        : existing.status || getDefaultRestoredStatus(entityType);
    await ref.set(
      {
        status: "trashed",
        previousStatus,
        deletedAt: now,
        deletedBy: auth.user.email,
        updatedAt: now,
      },
      { merge: true }
    );
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "ITEM_MOVED_TO_TRASH",
      entityType,
      entityId: id,
      details: { previousStatus },
    });
    return NextResponse.json({ ok: true, status: "trashed", previousStatus });
  }

  if (action === "restore") {
    const restoredStatus = existing.previousStatus || getDefaultRestoredStatus(entityType);
    await ref.set(
      {
        status: restoredStatus,
        previousStatus: null,
        deletedAt: null,
        deletedBy: null,
        updatedAt: now,
      },
      { merge: true }
    );
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "ITEM_RESTORED_FROM_TRASH",
      entityType,
      entityId: id,
      details: { restoredStatus },
    });
    return NextResponse.json({ ok: true, status: restoredStatus });
  }

  await ref.delete();
  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "ITEM_PERMANENTLY_DELETED",
    entityType,
    entityId: id,
  });
  return NextResponse.json({ ok: true, deleted: true });
}
