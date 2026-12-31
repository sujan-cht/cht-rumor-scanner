import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { hashIpForPrivacy, requireEditorialSession } from "@/lib/auth";
import { computeServerDHash, computeServerSha256 } from "@/lib/phash-server";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";
import { stripHtmlToText } from "@/lib/sanitize";
import { triageSubmitSchema } from "@/lib/validation";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

function sniffImageMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  // JPEG FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  // PNG 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "image/png";
  }
  // WEBP RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export async function GET(request: Request) {
  const auth = await requireEditorialSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get("status");

  const rows = statusFilter && statusFilter !== "all"
    ? await db
        .select()
        .from(schema.triageSubmissions)
        .where(eq(schema.triageSubmissions.status, statusFilter))
        .orderBy(desc(schema.triageSubmissions.createdAt))
        .limit(200)
    : await db
        .select()
        .from(schema.triageSubmissions)
        .orderBy(desc(schema.triageSubmissions.createdAt))
        .limit(200);

  return NextResponse.json({ items: rows });
}

export async function POST(request: Request) {
  const ip = getClientIpFromHeaders(request.headers);
  const rl = checkRateLimit(`triage:${ip}`, 8, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait before submitting another tip." },
      { status: 429 }
    );
  }

  const contentType = request.headers.get("content-type") || "";
  let rawFields: Record<string, unknown> = {};
  let uploadedFile: File | null = null;

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    rawFields = {
      claimText: String(form.get("claimText") ?? ""),
      suspectUrl: String(form.get("suspectUrl") ?? ""),
      district: String(form.get("district") ?? "all_cht"),
      platform: String(form.get("platform") ?? "facebook"),
      submitterNote: String(form.get("submitterNote") ?? ""),
      contactOptional: String(form.get("contactOptional") ?? ""),
    };
    const maybeFile = form.get("screenshot");
    if (maybeFile && typeof maybeFile === "object" && "arrayBuffer" in maybeFile && (maybeFile as File).size > 0) {
      uploadedFile = maybeFile as File;
    }
  } else {
    try {
      rawFields = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }
  }

  const parsed = triageSubmitSchema.safeParse(rawFields);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  let attachmentPath: string | null = null;
  let attachmentSha256: string | null = null;
  let attachmentPhash: string | null = null;
  let attachmentMime: string | null = null;

  if (uploadedFile) {
    if (uploadedFile.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Screenshot exceeds maximum allowed size of 5 MB." },
        { status: 400 }
      );
    }
    if (uploadedFile.type && !ALLOWED_MIME.has(uploadedFile.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, and WebP images are accepted." },
        { status: 400 }
      );
    }
    const buf = Buffer.from(await uploadedFile.arrayBuffer());
    const detectedMime = sniffImageMime(buf);
    if (!detectedMime) {
      return NextResponse.json(
        { error: "Uploaded file content does not match a valid JPG, PNG, or WebP image." },
        { status: 400 }
      );
    }
    const ext = detectedMime === "image/png" ? ".png" : detectedMime === "image/webp" ? ".webp" : ".jpg";
    const fileName = `tip-${crypto.randomUUID()}${ext}`;
    const uploadDir = process.env.UPLOAD_DIR || path.join(process.cwd(), "data", "uploads");
    fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(path.join(uploadDir, fileName), buf);

    attachmentPath = `/api/uploads/${fileName}`;
    attachmentSha256 = computeServerSha256(buf);
    attachmentPhash = await computeServerDHash(buf);
    attachmentMime = detectedMime;
  }

  const trackingCode = `CHT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.insert(schema.triageSubmissions).values({
    id,
    trackingCode,
    sourceType: "public_tip",
    claimText: stripHtmlToText(parsed.data.claimText, 3000),
    suspectUrl: parsed.data.suspectUrl || null,
    district: parsed.data.district,
    platform: parsed.data.platform,
    submitterNote: stripHtmlToText(parsed.data.submitterNote, 1500) || null,
    contactOptional: stripHtmlToText(parsed.data.contactOptional, 200) || null,
    attachmentPath,
    attachmentSha256,
    attachmentPhash,
    attachmentMime,
    status: "new",
    ipHash: hashIpForPrivacy(ip),
    createdAt: now,
    updatedAt: now,
  });

  return NextResponse.json(
    {
      ok: true,
      id,
      trackingCode,
      sha256: attachmentSha256,
      phash: attachmentPhash,
    },
    { status: 201 }
  );
}
