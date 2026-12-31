import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireEditorialSession, verifyEditorialRequest, writeAuditLog } from "@/lib/auth";
import { getAdminDb, hasAdminCredentials } from "@/lib/firebase-admin";
import { listFactFileItems, listFactFiles } from "@/lib/firestore-data";
import { mutateLocalStore } from "@/lib/local-store";
import { stripHtmlToText } from "@/lib/sanitize";
import { factFileCreateSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeDraftsParam = searchParams.get("includeDrafts") === "1";
  const isAdmin = includeDraftsParam ? Boolean(await verifyEditorialRequest(request)) : false;

  const [files, allItems] = await Promise.all([listFactFiles(isAdmin), listFactFileItems()]);
  const countMap = new Map<string, number>();
  for (const item of allItems) {
    countMap.set(item.factFileId, (countMap.get(item.factFileId) ?? 0) + 1);
  }
  return NextResponse.json({
    items: files.map((f) => ({ ...f, entryCount: countMap.get(f.id) ?? 0 })),
  });
}

export async function POST(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = factFileCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const d = parsed.data;
  const record = {
    id,
    slug: d.slug,
    titleBn: stripHtmlToText(d.titleBn, 300),
    titleEn: stripHtmlToText(d.titleEn, 300),
    subtitleBn: stripHtmlToText(d.subtitleBn, 600),
    subtitleEn: stripHtmlToText(d.subtitleEn, 600),
    incidentSummaryBn: stripHtmlToText(d.incidentSummaryBn, 5000),
    incidentSummaryEn: stripHtmlToText(d.incidentSummaryEn, 5000),
    district: d.district,
    status: d.status,
    coverImageUrl: "/images/factfile-dossier.jpg",
    isFeatured: d.isFeatured,
    isDemoTemplate: false,
    lastChangelogNoteBn: stripHtmlToText(d.lastChangelogNoteBn, 500) || null,
    lastChangelogNoteEn: stripHtmlToText(d.lastChangelogNoteEn, 500) || null,
    firstPublishedAt: now,
    lastUpdatedAt: now,
    deletedAt: null,
    deletedBy: null,
    previousStatus: null,
    createdAt: now,
    updatedAt: now,
  };

  if (hasAdminCredentials()) {
    await getAdminDb().collection("fact_files").doc(id).set(record);
  } else {
    mutateLocalStore((store) => {
      store.factFiles.unshift(record);
    });
  }

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FACT_FILE_CREATED",
    entityType: "fact_file",
    entityId: id,
    details: { slug: d.slug },
  });

  return NextResponse.json({ ok: true, id, slug: d.slug }, { status: 201 });
}
