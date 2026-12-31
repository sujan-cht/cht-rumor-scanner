import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase-admin";
import { stripHtmlToText } from "@/lib/sanitize";

const MAX_INLINE_BYTES = 450 * 1024; // Persist inline Data URL safely within Firestore 1MB doc limit

function sniffMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return "image/webp";
  }
  return null;
}

export async function POST(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const form = await request.formData();
  const file = form.get("file");
  if (!file || typeof file !== "object" || !("arrayBuffer" in file)) {
    return NextResponse.json({ error: "Image file required." }, { status: 400 });
  }

  const uploaded = file as File;
  if (uploaded.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "File exceeds 5 MB limit." }, { status: 400 });
  }

  const buf = Buffer.from(await uploaded.arrayBuffer());
  const mimeType = sniffMime(buf);
  if (!mimeType) {
    return NextResponse.json({ error: "Only valid JPG, PNG, or WebP images accepted." }, { status: 400 });
  }

  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
  const clientPhash = String(form.get("phash") || "").trim();
  const phash = /^[0-9a-fA-F]{16}$/.test(clientPhash) ? clientPhash.toLowerCase() : null;
  const filePath =
    buf.byteLength <= MAX_INLINE_BYTES
      ? `data:${mimeType};base64,${buf.toString("base64")}`
      : null;

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await getAdminDb().collection("evidence_items").doc(id).set({
    id,
    factCheckId: String(form.get("factCheckId") || "") || null,
    factFileItemId: null,
    labelBn: stripHtmlToText(String(form.get("labelBn") || "আর্কাইভকৃত প্রমাণ"), 200),
    labelEn: stripHtmlToText(String(form.get("labelEn") || "Archived Evidence"), 200),
    evidenceType: String(form.get("evidenceType") || "screenshot"),
    originalUrl: stripHtmlToText(String(form.get("originalUrl") || ""), 1000) || null,
    archiveUrl: stripHtmlToText(String(form.get("archiveUrl") || ""), 1000) || null,
    filePath,
    sha256,
    phash,
    mimeType,
    byteSize: buf.byteLength,
    isRedacted: String(form.get("isRedacted") || "") === "true",
    redactionNote: stripHtmlToText(String(form.get("redactionNote") || ""), 400) || null,
    capturedAt: now,
    createdAt: now,
  });

  await writeAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: "EVIDENCE_UPLOADED",
    entityType: "evidence_item",
    entityId: id,
    details: { sha256, phash, inlineStored: Boolean(filePath) },
  });

  return NextResponse.json(
    { ok: true, id, sha256, phash, byteSize: buf.byteLength, mimeType },
    { status: 201 }
  );
}
