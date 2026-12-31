import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { createAndDispatchAlert } from "@/lib/admin-alerts";
import { hashIpForPrivacy, requireEditorialSession } from "@/lib/auth";
import { getAdminDb, hasAdminCredentials } from "@/lib/firebase-admin";
import { listTriageSubmissions } from "@/lib/firestore-data";
import { analyzeClaimContent } from "@/lib/hate-disinfo-detector";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";
import { stripHtmlToText } from "@/lib/sanitize";
import { triageSubmitSchema } from "@/lib/validation";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_INLINE_BYTES = 450 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

function sniffImageMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return "image/webp";
  }
  return null;
}

export async function GET(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get("status") || "all";
  const items = await listTriageSubmissions(statusFilter);
  return NextResponse.json({ items });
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
  let clientPhash: string | null = null;

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    rawFields = {
      claimText: String(form.get("claimText") ?? ""),
      suspectUrl: String(form.get("suspectUrl") ?? ""),
      district: String(form.get("district") ?? "all_cht"),
      platform: String(form.get("platform") ?? "facebook"),
      submitterNote: String(form.get("submitterNote") ?? ""),
      contactOptional: String(form.get("contactOptional") ?? ""),
      sourceType: String(form.get("sourceType") ?? "public_tip") || "public_tip",
    };
    const maybePhash = String(form.get("phash") ?? "").trim();
    if (/^[0-9a-fA-F]{16}$/.test(maybePhash)) clientPhash = maybePhash.toLowerCase();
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
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  let attachmentPath: string | null = null;
  let attachmentSha256: string | null = null;
  const attachmentPhash: string | null = clientPhash;
  let attachmentMime: string | null = null;

  if (uploadedFile) {
    if (uploadedFile.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "Screenshot exceeds maximum allowed size of 5 MB." }, { status: 400 });
    }
    if (uploadedFile.type && !ALLOWED_MIME.has(uploadedFile.type)) {
      return NextResponse.json({ error: "Only JPG, PNG, and WebP images are accepted." }, { status: 400 });
    }
    const buf = Buffer.from(await uploadedFile.arrayBuffer());
    const detectedMime = sniffImageMime(buf);
    if (!detectedMime) {
      return NextResponse.json(
        { error: "Uploaded file content does not match a valid JPG, PNG, or WebP image." },
        { status: 400 }
      );
    }
    attachmentSha256 = crypto.createHash("sha256").update(buf).digest("hex");
    attachmentMime = detectedMime;
    if (buf.byteLength <= MAX_INLINE_BYTES) {
      attachmentPath = `data:${detectedMime};base64,${buf.toString("base64")}`;
    }
  }

  const cleanClaim = stripHtmlToText(parsed.data.claimText, 3000);
  const cleanNote = stripHtmlToText(parsed.data.submitterNote, 1500) || null;
  const sourceType = parsed.data.sourceType || "public_tip";

  // Automatically score tip using handbook-grounded hate/disinfo analyzer
  const analysis = analyzeClaimContent(`${cleanClaim} ${cleanNote || ""}`, {
    url: parsed.data.suspectUrl || null,
  });

  const trackingCode = `CHT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  // Auto-notify admin when tip has any elevated risk signal or comes directly from the analyzer/bookmarklet/share target
  const shouldAutoAlert =
    analysis.requiresAutoAlert ||
    analysis.riskScore >= 30 ||
    sourceType === "bookmarklet" ||
    sourceType === "pwa_share" ||
    sourceType === "analyzer_report";

  const triageRecord = {
    id,
    trackingCode,
    sourceType,
    claimText: cleanClaim,
    suspectUrl: parsed.data.suspectUrl || null,
    district: parsed.data.district,
    platform: parsed.data.platform,
    submitterNote: cleanNote,
    contactOptional: stripHtmlToText(parsed.data.contactOptional, 200) || null,
    attachmentPath,
    attachmentSha256,
    attachmentPhash,
    attachmentMime,
    status: "new",
    assignedToUserId: null,
    linkedFactCheckId: null,
    reviewNote: null,
    ipHash: hashIpForPrivacy(ip),
    riskScore: analysis.riskScore,
    alertLevel: analysis.alertLevel,
    disorderType: analysis.disorderType,
    matchedTargetsJson: JSON.stringify(analysis.matchedTargets),
    manipulationTacticsJson: JSON.stringify(analysis.manipulationTactics),
    autoAlerted: shouldAutoAlert,
    createdAt: now,
    updatedAt: now,
  };

  if (hasAdminCredentials()) {
    await getAdminDb().collection("triage_submissions").doc(id).set(triageRecord);
  } else {
    const dataDir = path.join(process.cwd(), "data");
    fs.mkdirSync(dataDir, { recursive: true });
    const file = path.join(dataDir, "cpanel-triage.json");
    const current = fs.existsSync(file)
      ? (JSON.parse(fs.readFileSync(file, "utf8")) as Array<Record<string, unknown>>)
      : [];
    current.unshift(triageRecord);
    fs.writeFileSync(file, JSON.stringify(current.slice(0, 500), null, 2), "utf8");
  }

  if (shouldAutoAlert) {
    const alertSourceMap = {
      public_tip: "public_tip",
      bookmarklet: "bookmarklet",
      pwa_share: "pwa_share",
      analyzer_report: "public_tip",
    } as const;
    await createAndDispatchAlert({
      sourceType: alertSourceMap[sourceType],
      sourceLabel: `Tip-Line (${trackingCode} • ${parsed.data.platform})`,
      title: cleanClaim.slice(0, 160),
      excerpt: cleanClaim,
      url: parsed.data.suspectUrl || null,
      platform: parsed.data.platform,
      districts:
        analysis.matchedDistricts.length > 0
          ? analysis.matchedDistricts
          : [parsed.data.district],
      matchedTargets: analysis.matchedTargets,
      matchedTerms: analysis.matchedSignals.map((s) => s.term),
      manipulationTactics: analysis.manipulationTactics,
      riskScore: Math.max(analysis.riskScore, sourceType === "public_tip" ? 0 : 28),
      alertLevel:
        analysis.alertLevel === "none" ? "medium" : analysis.alertLevel,
      disorderType: analysis.disorderType,
      reasonsBn: analysis.reasonsBn,
      reasonsEn: analysis.reasonsEn,
      linkedTriageId: id,
    }).catch(() => {});
  }

  return NextResponse.json(
    {
      ok: true,
      id,
      trackingCode,
      sha256: attachmentSha256,
      phash: attachmentPhash,
      riskScore: analysis.riskScore,
      alertLevel: analysis.alertLevel,
      disorderType: analysis.disorderType,
      autoAlerted: shouldAutoAlert,
    },
    { status: 201 }
  );
}
