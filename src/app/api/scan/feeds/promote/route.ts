import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { stripHtmlToText } from "@/lib/sanitize";

const promoteSchema = z.object({
  action: z.enum(["send_to_triage", "create_draft"]),
  title: z.string().trim().min(3).max(300),
  url: z.string().trim().url().max(1000).optional().or(z.literal("")),
  snippet: z.string().trim().max(1500).optional().or(z.literal("")),
  district: z
    .enum(["rangamati", "khagrachhari", "bandarban", "all_cht", "national"])
    .default("all_cht"),
  sourceName: z.string().trim().max(200).optional(),
});

export async function POST(request: Request) {
  const auth = await requireEditorialSession(request, ["admin", "editor", "reviewer"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = promoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload.", issues: parsed.error.issues }, { status: 400 });
  }

  const d = parsed.data;
  const now = new Date().toISOString();

  if (d.action === "send_to_triage") {
    const id = crypto.randomUUID();
    const trackingCode = `CHT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    await db.insert(schema.triageSubmissions).values({
      id,
      trackingCode,
      sourceType: "feed_hit",
      claimText: stripHtmlToText(d.title, 3000),
      suspectUrl: d.url || null,
      district: d.district,
      platform: "mainstream_media",
      submitterNote: stripHtmlToText(
        `Promoted from Scanner Lab Live Feed (${d.sourceName || "RSS/GDELT"}). ${d.snippet || ""}`,
        1500
      ),
      status: "new",
      assignedToUserId: auth.user.id,
      createdAt: now,
      updatedAt: now,
    });

    await writeAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: "FEED_HIT_SENT_TO_TRIAGE",
      entityType: "triage_submission",
      entityId: id,
      details: { trackingCode, url: d.url },
    });

    return NextResponse.json({ ok: true, triageId: id, trackingCode }, { status: 201 });
  }

  const id = crypto.randomUUID();
  const baseSlug = stripHtmlToText(d.title, 60)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const slug = `${baseSlug || "draft-claim"}-${crypto.randomBytes(3).toString("hex")}`;

  await db.insert(schema.factChecks).values({
    id,
    slug,
    titleBn: `[খসড়া] ${stripHtmlToText(d.title, 260)}`,
    titleEn: `[DRAFT] ${stripHtmlToText(d.title, 260)}`,
    summaryBn: stripHtmlToText(d.snippet || d.title, 800),
    summaryEn: stripHtmlToText(d.snippet || d.title, 800),
    verdict: "DISPUTED_UNVERIFIED",
    district: d.district,
    mediaType: "news_article",
    topicTagsJson: JSON.stringify(["national_media"]),
    platformsJson: JSON.stringify(["mainstream_media"]),
    claimDate: now.slice(0, 10),
    firstPublishedAt: now,
    lastUpdatedAt: now,
    claimedTextBn: stripHtmlToText(d.title, 2000),
    claimedTextEn: stripHtmlToText(d.title, 2000),
    spreadSocialJson: JSON.stringify([]),
    spreadMediaJson: JSON.stringify(
      d.url ? [{ name: d.sourceName || "Monitored Feed", url: d.url, archiveUrl: "" }] : []
    ),
    factEvidenceBn: "[যাচাই প্রয়োজন] লাইভ ফিড থেকে খসড়া হিসেবে যুক্ত হয়েছে। মানব সম্পাদকের চূড়ান্ত যাচাইয়ের পূর্বে প্রকাশ করবেন না।",
    factEvidenceEn: "[Needs Verification] Imported from Live Feed Monitor. Human editorial verification required before publishing.",
    coverImageUrl: "/images/factfile-dossier.jpg",
    authorName: auth.user.name,
    status: "draft",
    isFeatured: false,
    isTrending: false,
    isDemoTemplate: false,
    createdAt: now,
    updatedAt: now,
  });

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FEED_HIT_DRAFT_CREATED",
    entityType: "fact_check",
    entityId: id,
    details: { slug, url: d.url },
  });

  return NextResponse.json({ ok: true, factCheckId: id, slug }, { status: 201 });
}
