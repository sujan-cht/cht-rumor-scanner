import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireEditorialSession, verifyEditorialRequest, writeAuditLog } from "@/lib/auth";
import { getAdminDb, hasAdminCredentials } from "@/lib/firebase-admin";
import { getFactFileByIdOrSlug, listFactFileItems } from "@/lib/firestore-data";
import {
  deleteLocalEntityPermanently,
  mutateLocalStore,
  trashLocalEntity,
} from "@/lib/local-store";
import { stripHtmlToText } from "@/lib/sanitize";
import { factFileItemCreateSchema } from "@/lib/validation";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const isAdmin = Boolean(await verifyEditorialRequest(request));
  const factFile = await getFactFileByIdOrSlug(slug, { includeTrashed: isAdmin });
  if (!factFile || (factFile.status !== "published" && !isAdmin)) {
    return NextResponse.json({ error: "Fact File not found." }, { status: 404 });
  }
  const items = await listFactFileItems(factFile.id);
  return NextResponse.json({ factFile, items });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { slug } = await context.params;
  const factFile = await getFactFileByIdOrSlug(slug, { includeTrashed: true });
  if (!factFile) return NextResponse.json({ error: "Fact File not found." }, { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = factFileItemCreateSchema.safeParse({
    ...(body as Record<string, unknown>),
    factFileId: factFile.id,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 400 });
  }

  const d = parsed.data;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const anchorSlug = `claim-${d.entryNumber.replace(/[^a-z0-9]/gi, "").toLowerCase()}-${Date.now().toString(36)}`;
  const itemRecord = {
    id,
    factFileId: factFile.id,
    entryNumber: d.entryNumber.padStart(2, "0"),
    anchorSlug,
    titleBn: stripHtmlToText(d.titleBn, 300),
    titleEn: stripHtmlToText(d.titleEn, 300),
    miniVerdict: d.miniVerdict,
    claimedBn: stripHtmlToText(d.claimedBn, 3000),
    claimedEn: stripHtmlToText(d.claimedEn, 3000),
    spreadSocialJson: "[]",
    spreadMediaJson: "[]",
    factBn: stripHtmlToText(d.factBn, 6000),
    factEn: stripHtmlToText(d.factEn, 6000),
    competingPerspectivesBn: stripHtmlToText(d.competingPerspectivesBn, 3000) || null,
    competingPerspectivesEn: stripHtmlToText(d.competingPerspectivesEn, 3000) || null,
    sourcesJson: "[]",
    publishedAt: now,
    updatedAt: now,
  };
  const changelogPatch = {
    lastUpdatedAt: now,
    updatedAt: now,
    lastChangelogNoteBn: `এন্ট্রি ${d.entryNumber.padStart(2, "0")} যুক্ত হয়েছে: ${stripHtmlToText(d.titleBn, 120)}`,
    lastChangelogNoteEn: `Added entry ${d.entryNumber.padStart(2, "0")}: ${stripHtmlToText(d.titleEn, 120)}`,
  };

  if (hasAdminCredentials()) {
    const db = getAdminDb();
    await db.collection("fact_file_items").doc(id).set(itemRecord);
    await db.collection("fact_files").doc(factFile.id).set(changelogPatch, { merge: true });
  } else {
    mutateLocalStore((store) => {
      store.factFileItems.push(itemRecord);
      const idx = store.factFiles.findIndex((f) => f.id === factFile.id);
      if (idx !== -1) store.factFiles[idx] = { ...store.factFiles[idx], ...changelogPatch };
    });
  }

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FACT_FILE_ITEM_ADDED",
    entityType: "fact_file",
    entityId: factFile.id,
    details: { entryNumber: d.entryNumber, miniVerdict: d.miniVerdict },
  });

  return NextResponse.json({ ok: true, id, anchorSlug }, { status: 201 });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { slug } = await context.params;
  const existing = await getFactFileByIdOrSlug(slug, { includeTrashed: true });
  if (!existing) return NextResponse.json({ error: "Fact File not found." }, { status: 404 });

  let body: { status?: string; isFeatured?: boolean };
  try {
    body = (await request.json()) as { status?: string; isFeatured?: boolean };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { updatedAt: now, lastUpdatedAt: now };
  if (body.status && ["draft", "published"].includes(body.status)) patch.status = body.status;
  if (typeof body.isFeatured === "boolean") patch.isFeatured = body.isFeatured;

  if (hasAdminCredentials()) {
    await getAdminDb().collection("fact_files").doc(existing.id).set(patch, { merge: true });
  } else {
    mutateLocalStore((store) => {
      const idx = store.factFiles.findIndex((f) => f.id === existing.id);
      if (idx !== -1) store.factFiles[idx] = { ...store.factFiles[idx], ...patch };
    });
  }

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FACT_FILE_UPDATED",
    entityType: "fact_file",
    entityId: existing.id,
    details: patch,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { slug } = await context.params;
  const permanent = new URL(request.url).searchParams.get("permanent") === "true";
  const existing = await getFactFileByIdOrSlug(slug, { includeTrashed: true });
  if (!existing) return NextResponse.json({ error: "Fact File not found." }, { status: 404 });

  if (hasAdminCredentials()) {
    const ref = getAdminDb().collection("fact_files").doc(existing.id);
    if (permanent) {
      await ref.delete();
      await writeAuditLog({
        userId: auth.user.id,
        userEmail: auth.user.email,
        action: "FACT_FILE_PERMANENTLY_DELETED",
        entityType: "fact_file",
        entityId: existing.id,
      });
      return NextResponse.json({ ok: true, deleted: true });
    }
    const previousStatus = existing.status === "trashed" ? existing.previousStatus || "published" : existing.status;
    const now = new Date().toISOString();
    await ref.set(
      { status: "trashed", previousStatus, deletedAt: now, deletedBy: auth.user.email, updatedAt: now },
      { merge: true }
    );
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "FACT_FILE_MOVED_TO_TRASH",
      entityType: "fact_file",
      entityId: existing.id,
      details: { previousStatus },
    });
    return NextResponse.json({ ok: true, status: "trashed", previousStatus });
  }

  if (permanent) {
    deleteLocalEntityPermanently("fact_file", existing.id);
    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "FACT_FILE_PERMANENTLY_DELETED",
      entityType: "fact_file",
      entityId: existing.id,
    });
    return NextResponse.json({ ok: true, deleted: true });
  }

  const res = trashLocalEntity("fact_file", existing.id, auth.user.email);
  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FACT_FILE_MOVED_TO_TRASH",
    entityType: "fact_file",
    entityId: existing.id,
    details: { previousStatus: res.previousStatus },
  });
  return NextResponse.json({ ok: true, status: "trashed", previousStatus: res.previousStatus });
}
