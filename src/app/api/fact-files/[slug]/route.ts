import crypto from "node:crypto";
import { asc, eq, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { stripHtmlToText } from "@/lib/sanitize";
import { factFileItemCreateSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const rows = await db
    .select()
    .from(schema.factFiles)
    .where(or(eq(schema.factFiles.slug, slug), eq(schema.factFiles.id, slug)))
    .limit(1);

  if (!rows[0]) {
    return NextResponse.json({ error: "Fact File not found." }, { status: 404 });
  }

  const items = await db
    .select()
    .from(schema.factFileItems)
    .where(eq(schema.factFileItems.factFileId, rows[0].id))
    .orderBy(asc(schema.factFileItems.entryNumber));

  return NextResponse.json({ factFile: rows[0], items });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireEditorialSession(request, ["admin", "editor"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { slug } = await context.params;
  const fileRows = await db
    .select()
    .from(schema.factFiles)
    .where(or(eq(schema.factFiles.slug, slug), eq(schema.factFiles.id, slug)))
    .limit(1);

  if (!fileRows[0]) {
    return NextResponse.json({ error: "Fact File not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = factFileItemCreateSchema.safeParse({
    ...(body as Record<string, unknown>),
    factFileId: fileRows[0].id,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 400 });
  }

  const d = parsed.data;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const anchorSlug = `claim-${d.entryNumber.replace(/[^a-z0-9]/gi, "").toLowerCase()}-${Date.now().toString(36)}`;

  await db.insert(schema.factFileItems).values({
    id,
    factFileId: fileRows[0].id,
    entryNumber: d.entryNumber.padStart(2, "0"),
    anchorSlug,
    titleBn: stripHtmlToText(d.titleBn, 300),
    titleEn: stripHtmlToText(d.titleEn, 300),
    miniVerdict: d.miniVerdict,
    claimedBn: stripHtmlToText(d.claimedBn, 3000),
    claimedEn: stripHtmlToText(d.claimedEn, 3000),
    factBn: stripHtmlToText(d.factBn, 6000),
    factEn: stripHtmlToText(d.factEn, 6000),
    competingPerspectivesBn: stripHtmlToText(d.competingPerspectivesBn, 3000) || null,
    competingPerspectivesEn: stripHtmlToText(d.competingPerspectivesEn, 3000) || null,
    publishedAt: now,
    updatedAt: now,
  });

  await db
    .update(schema.factFiles)
    .set({
      lastUpdatedAt: now,
      updatedAt: now,
      lastChangelogNoteBn: `এন্ট্রি ${d.entryNumber.padStart(2, "0")} যুক্ত হয়েছে: ${stripHtmlToText(d.titleBn, 120)}`,
      lastChangelogNoteEn: `Added entry ${d.entryNumber.padStart(2, "0")}: ${stripHtmlToText(d.titleEn, 120)}`,
    })
    .where(eq(schema.factFiles.id, fileRows[0].id));

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FACT_FILE_ITEM_ADDED",
    entityType: "fact_file",
    entityId: fileRows[0].id,
    details: { entryNumber: d.entryNumber, miniVerdict: d.miniVerdict },
  });

  return NextResponse.json({ ok: true, id, anchorSlug }, { status: 201 });
}
