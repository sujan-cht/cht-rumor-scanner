import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { requireEditorialSession, writeAuditLog } from "@/lib/auth";
import { computeServerDHash, computeServerSha256 } from "@/lib/phash-server";
import { stripHtmlToText } from "@/lib/sanitize";

const MAX_BYTES = 8 * 1024 * 1024;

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
  const auth = await requireEditorialSession(request, ["admin", "editor"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!file || typeof file !== "object" || !("arrayBuffer" in file)) {
    return NextResponse.json({ error: "Image file required." }, { status: 400 });
  }

  const uploaded = file as File;
  if (uploaded.size > MAX_BYTES) {
    return NextResponse.json({ error: "File exceeds 8 MB limit." }, { status: 400 });
  }

  const buf = Buffer.from(await uploaded.arrayBuffer());
  const mimeType = sniffMime(buf);
  if (!mimeType) {
    return NextResponse.json({ error: "Only valid JPG, PNG, or WebP images accepted." }, { status: 400 });
  }

  const ext = mimeType === "image/png" ? ".png" : mimeType === "image/webp" ? ".webp" : ".jpg";
  const filename = `ev-${crypto.randomUUID()}${ext}`;
  const uploadDir = process.env.UPLOAD_DIR || path.join(process.cwd(), "data", "uploads");
  fs.mkdirSync(uploadDir, { recursive: true });
  fs.writeFileSync(path.join(uploadDir, filename), buf);

  const sha256 = computeServerSha256(buf);
  const phash = await computeServerDHash(buf);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.insert(schema.evidenceItems).values({
    id,
    factCheckId: String(form.get("factCheckId") || "") || null,
    labelBn: stripHtmlToText(String(form.get("labelBn") || "আর্কাইভকৃত প্রমাণ"), 200),
    labelEn: stripHtmlToText(String(form.get("labelEn") || "Archived Evidence"), 200),
    evidenceType: String(form.get("evidenceType") || "screenshot"),
    originalUrl: stripHtmlToText(String(form.get("originalUrl") || ""), 1000) || null,
    archiveUrl: stripHtmlToText(String(form.get("archiveUrl") || ""), 1000) || null,
    filePath: `/api/uploads/${filename}`,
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
    details: { sha256, phash },
  });

  return NextResponse.json({
    ok: true,
    id,
    filePath: `/api/uploads/${filename}`,
    sha256,
    phash,
    byteSize: buf.byteLength,
    mimeType,
  }, { status: 201 });
}
