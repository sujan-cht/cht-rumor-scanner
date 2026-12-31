import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { stripHtmlToText } from "@/lib/sanitize";
import { factFileCreateSchema } from "@/lib/validation";

export async function GET() {
  const files = await db
    .select()
    .from(schema.factFiles)
    .where(eq(schema.factFiles.status, "published"))
    .orderBy(desc(schema.factFiles.lastUpdatedAt));

  const allItems = await db.select().from(schema.factFileItems);
  const countMap = new Map<string, number>();
  for (const item of allItems) {
    countMap.set(item.factFileId, (countMap.get(item.factFileId) ?? 0) + 1);
  }

  return NextResponse.json({
    items: files.map((f) => ({ ...f, entryCount: countMap.get(f.id) ?? 0 })),
  });
}

export async function POST(request: Request) {
  const auth = await requireEditorialSession(request, ["admin", "editor"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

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

  await db.insert(schema.factFiles).values({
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
    isDemoTemplate: d.isDemoTemplate,
    lastChangelogNoteBn: stripHtmlToText(d.lastChangelogNoteBn, 500) || null,
    lastChangelogNoteEn: stripHtmlToText(d.lastChangelogNoteEn, 500) || null,
    firstPublishedAt: now,
    lastUpdatedAt: now,
    createdAt: now,
    updatedAt: now,
  });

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
