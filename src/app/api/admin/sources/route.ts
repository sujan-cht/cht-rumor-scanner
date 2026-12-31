import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { getAdminDb, hasAdminCredentials } from "@/lib/firebase-admin";
import { listFeedSources } from "@/lib/firestore-data";
import { mutateLocalStore } from "@/lib/local-store";
import { validatePublicUrl } from "@/lib/ssrf";
import { feedSourceCreateSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const items = await listFeedSources(false);
  return NextResponse.json({ items });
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

  const parsed = feedSourceCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input.", issues: parsed.error.issues }, { status: 400 });
  }

  const check = await validatePublicUrl(parsed.data.url);
  if (!check.safe) {
    return NextResponse.json({ error: `Feed URL blocked: ${check.reason}` }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const record = {
    id,
    name: parsed.data.name,
    feedType: parsed.data.feedType,
    url: parsed.data.url,
    language: parsed.data.language,
    districtFocus: parsed.data.districtFocus,
    isActive: parsed.data.isActive,
    lastScannedAt: null,
    lastStatus: null,
    lastError: null,
    createdAt: new Date().toISOString(),
  };

  if (hasAdminCredentials()) {
    await getAdminDb().collection("feed_sources").doc(id).set(record);
  } else {
    mutateLocalStore((store) => {
      store.feedSources.push(record);
    });
  }

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FEED_SOURCE_ADDED",
    entityType: "feed_source",
    entityId: id,
    details: { name: parsed.data.name, url: parsed.data.url },
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });

  if (hasAdminCredentials()) {
    await getAdminDb().collection("feed_sources").doc(id).delete();
  } else {
    mutateLocalStore((store) => {
      store.feedSources = store.feedSources.filter((s) => s.id !== id);
    });
  }

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FEED_SOURCE_DELETED",
    entityType: "feed_source",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
