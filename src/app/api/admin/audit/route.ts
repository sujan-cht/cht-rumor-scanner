import { NextResponse } from "next/server";
import { requireEditorialSession } from "@/lib/auth";
import { listAuditLogs } from "@/lib/firestore-data";

export async function GET(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const items = await listAuditLogs(150);
  return NextResponse.json({ items });
}
