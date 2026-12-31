import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireEditorialSession, verifyEditorialRequest, writeAuditLog } from "@/lib/auth";
import { getAdminDb, hasAdminCredentials } from "@/lib/firebase-admin";
import { listFactChecks } from "@/lib/firestore-data";
import { mutateLocalStore } from "@/lib/local-store";
import { stripHtmlToText } from "@/lib/sanitize";
import { factCheckCreateSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeDraftsParam = searchParams.get("includeDrafts") === "1";
  const includeTrashedParam = searchParams.get("includeTrashed") === "1";
  const isAdmin =
    includeDraftsParam || includeTrashedParam
      ? Boolean(await verifyEditorialRequest(request))
      : false;

  const page = Math.max(1, Number(searchParams.get("page") || 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 12) || 12));

  const all = await listFactChecks({
    includeDrafts: isAdmin && includeDraftsParam,
    includeTrashed: isAdmin && includeTrashedParam,
    q: (searchParams.get("q") || "").trim(),
    district: searchParams.get("district") || "",
    verdict: searchParams.get("verdict") || "",
    platform: searchParams.get("platform") || "",
    mediaType: searchParams.get("mediaType") || "",
    topic: searchParams.get("topic") || "",
    from: searchParams.get("from") || "",
    to: searchParams.get("to") || "",
  });

  const total = all.length;
  const items = all.slice((page - 1) * limit, page * limit);

  return NextResponse.json({
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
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
  const record = {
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
    isDemoTemplate: false,
    disorderType: data.disorderType || null,
    sevenType: data.sevenType || null,
    manipulationTacticsJson: JSON.stringify(data.manipulationTactics ?? []),
    truthLeadBn: stripHtmlToText(data.truthLeadBn, 1000) || null,
    truthLeadEn: stripHtmlToText(data.truthLeadEn, 1000) || null,
    viewCount: 0,
    deletedAt: null,
    deletedBy: null,
    previousStatus: null,
    createdAt: now,
    updatedAt: now,
  };

  if (hasAdminCredentials()) {
    await getAdminDb().collection("fact_checks").doc(id).set(record);
  } else {
    mutateLocalStore((store) => {
      store.factChecks.unshift(record);
    });
  }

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
