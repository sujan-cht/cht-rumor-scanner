import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireEditorialSession, verifyEditorialRequest, writeAuditLog } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase-admin";
import { getFactFileByIdOrSlug, listFactFileItems } from "@/lib/firestore-data";
import { stripHtmlToText } from "@/lib/sanitize";
import { factFileItemCreateSchema } from "@/lib/validation";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const factFile = await getFactFileByIdOrSlug(slug);
  if (!factFile || (factFile.status !== "published" && !(await verifyEditorialRequest(request)))) {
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
  const factFile = await getFactFileByIdOrSlug(slug);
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
  const db = getAdminDb();

  await db.collection("fact_file_items").doc(id).set({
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
  });

  await db.collection("fact_files").doc(factFile.id).set(
    {
      lastUpdatedAt: now,
      updatedAt: now,
      lastChangelogNoteBn: `এন্ট্রি ${d.entryNumber.padStart(2, "0")} যুক্ত হয়েছে: ${stripHtmlToText(d.titleBn, 120)}`,
      lastChangelogNoteEn: `Added entry ${d.entryNumber.padStart(2, "0")}: ${stripHtmlToText(d.titleEn, 120)}`,
    },
    { merge: true }
  );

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
