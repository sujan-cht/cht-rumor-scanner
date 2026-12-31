import crypto from "node:crypto";
import { and, desc, eq, gte, like, lte, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { getSessionFromCookies, requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { stripHtmlToText } from "@/lib/sanitize";
import { factCheckCreateSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const district = searchParams.get("district") || "";
  const verdict = searchParams.get("verdict") || "";
  const platform = searchParams.get("platform") || "";
  const mediaType = searchParams.get("mediaType") || "";
  const topic = searchParams.get("topic") || "";
  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";
  const includeDrafts = searchParams.get("includeDrafts") === "1";
  const page = Math.max(1, Number(searchParams.get("page") || 1) || 1);
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 12) || 12));

  const conditions = [];

  if (includeDrafts) {
    const user = await getSessionFromCookies();
    if (!user) {
      conditions.push(eq(schema.factChecks.status, "published"));
    }
  } else {
    conditions.push(eq(schema.factChecks.status, "published"));
  }

  if (district && district !== "all") {
    conditions.push(eq(schema.factChecks.district, district));
  }
  if (verdict && verdict !== "all") {
    conditions.push(eq(schema.factChecks.verdict, verdict));
  }
  if (mediaType && mediaType !== "all") {
    conditions.push(eq(schema.factChecks.mediaType, mediaType));
  }
  if (platform && platform !== "all") {
    conditions.push(like(schema.factChecks.platformsJson, `%"${platform}"%`));
  }
  if (topic && topic !== "all") {
    conditions.push(
      or(
        like(schema.factChecks.topicTagsJson, `%"${topic}"%`),
        eq(schema.factChecks.district, topic)
      )
    );
  }
  if (from) {
    conditions.push(gte(schema.factChecks.firstPublishedAt, from));
  }
  if (to) {
    conditions.push(lte(schema.factChecks.firstPublishedAt, `${to}T23:59:59.999Z`));
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        like(schema.factChecks.titleBn, pattern),
        like(schema.factChecks.titleEn, pattern),
        like(schema.factChecks.summaryBn, pattern),
        like(schema.factChecks.summaryEn, pattern),
        like(schema.factChecks.claimedTextBn, pattern),
        like(schema.factChecks.claimedTextEn, pattern)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.factChecks)
    .where(whereClause);

  const items = await db
    .select()
    .from(schema.factChecks)
    .where(whereClause)
    .orderBy(desc(schema.factChecks.firstPublishedAt))
    .limit(limit)
    .offset((page - 1) * limit);

  return NextResponse.json({
    items,
    total: Number(count ?? 0),
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(Number(count ?? 0) / limit)),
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

  const parsed = factCheckCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.insert(schema.factChecks).values({
    id,
    slug: data.slug,
    titleBn: stripHtmlToText(data.titleBn, 300),
    titleEn: stripHtmlToText(data.titleEn, 300),
    summaryBn: stripHtmlToText(data.summaryBn, 1000),
    summaryEn: stripHtmlToText(data.summaryEn, 1000),
    verdict: data.verdict,
    district: data.district,
    mediaType: data.mediaType,
    topicTagsJson: JSON.stringify(data.topicTags),
    platformsJson: JSON.stringify(data.platforms),
    claimDate: data.claimDate || null,
    firstPublishedAt: now,
    lastUpdatedAt: now,
    claimedTextBn: stripHtmlToText(data.claimedTextBn, 4000),
    claimedTextEn: stripHtmlToText(data.claimedTextEn, 4000),
    spreadSocialJson: JSON.stringify(data.spreadSocial),
    spreadMediaJson: JSON.stringify(data.spreadMedia),
    factEvidenceBn: stripHtmlToText(data.factEvidenceBn, 12000),
    factEvidenceEn: stripHtmlToText(data.factEvidenceEn, 12000),
    competingPerspectivesBn: stripHtmlToText(data.competingPerspectivesBn, 6000) || null,
    competingPerspectivesEn: stripHtmlToText(data.competingPerspectivesEn, 6000) || null,
    coverImageUrl: data.coverImageUrl || "/images/cht-hills-editorial.jpg",
    authorName: data.authorName || auth.user.name,
    status: data.status,
    isFeatured: data.isFeatured,
    isTrending: data.isTrending,
    isDemoTemplate: data.isDemoTemplate,
    createdAt: now,
    updatedAt: now,
  });

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FACT_CHECK_CREATED",
    entityType: "fact_check",
    entityId: id,
    details: { slug: data.slug, verdict: data.verdict, status: data.status },
  });

  return NextResponse.json({ ok: true, id, slug: data.slug }, { status: 201 });
}
