import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase-admin";
import { stripHtmlToText } from "@/lib/sanitize";
import { correctionCreateSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = correctionCreateSchema.safeParse(body);
  if (!parsed.success || (!parsed.data.factCheckId && !parsed.data.factFileId)) {
    return NextResponse.json(
      { error: "Provide correction notes and link to a Fact-Check or Fact File." },
      { status: 400 }
    );
  }

  const id = crypto.randomUUID();
  const d = parsed.data;
  await getAdminDb().collection("corrections").doc(id).set({
    id,
    factCheckId: d.factCheckId || null,
    factFileId: d.factFileId || null,
    correctionType: d.correctionType,
    noteBn: stripHtmlToText(d.noteBn, 1500),
    noteEn: stripHtmlToText(d.noteEn, 1500),
    previousVerdict: d.previousVerdict || null,
    newVerdict: d.newVerdict || null,
    editorName: auth.user.name,
    createdAt: new Date().toISOString(),
  });

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "CORRECTION_LOGGED",
    entityType: d.factCheckId ? "fact_check" : "fact_file",
    entityId: d.factCheckId || d.factFileId || id,
    details: { correctionType: d.correctionType },
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}
