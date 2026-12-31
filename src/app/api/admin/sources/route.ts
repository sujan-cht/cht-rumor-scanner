import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { validatePublicUrl } from "@/lib/ssrf";
import { feedSourceCreateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireEditorialSession();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const sources = await db.select().from(schema.feedSources).orderBy(schema.feedSources.name);
  return NextResponse.json({ items: sources });
}

export async function POST(request: Request) {
  const auth = await requireEditorialSession(request, ["admin", "editor"]);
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
  await db.insert(schema.feedSources).values({
    id,
    name: parsed.data.name,
    feedType: parsed.data.feedType,
    url: parsed.data.url,
    language: parsed.data.language,
    districtFocus: parsed.data.districtFocus,
    isActive: parsed.data.isActive,
    createdAt: new Date().toISOString(),
  });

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
  const auth = await requireEditorialSession(request, ["admin", "editor"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });

  await db.delete(schema.feedSources).where(eq(schema.feedSources.id, id));
  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "FEED_SOURCE_DELETED",
    entityType: "feed_source",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
