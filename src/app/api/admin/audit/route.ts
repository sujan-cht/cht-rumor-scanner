import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { requireEditorialSession } from "@/lib/auth";

export async function GET() {
  const auth = await requireEditorialSession();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const logs = await db
    .select()
    .from(schema.auditLogs)
    .orderBy(desc(schema.auditLogs.createdAt))
    .limit(150);

  return NextResponse.json({ items: logs });
}
