import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { normalizeText } from "@/lib/text-similarity";
import { riskKeywordCreateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireEditorialSession();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const items = await db.select().from(schema.riskKeywords).orderBy(schema.riskKeywords.category, schema.riskKeywords.term);
  return NextResponse.json({ items });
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

  const parsed = riskKeywordCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input.", issues: parsed.error.issues }, { status: 400 });
  }

  const id = crypto.randomUUID();
  await db.insert(schema.riskKeywords).values({
    id,
    term: parsed.data.term,
    normalizedTerm: normalizeText(parsed.data.term),
    language: parsed.data.language,
    category: parsed.data.category,
    severity: parsed.data.severity,
    note: parsed.data.note || null,
    isActive: true,
    createdAt: new Date().toISOString(),
  });

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "RISK_KEYWORD_ADDED",
    entityType: "risk_keyword",
    entityId: id,
    details: { term: parsed.data.term, category: parsed.data.category, severity: parsed.data.severity },
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await requireEditorialSession(request, ["admin", "editor"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });

  await db.delete(schema.riskKeywords).where(eq(schema.riskKeywords.id, id));
  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "RISK_KEYWORD_DELETED",
    entityType: "risk_keyword",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
