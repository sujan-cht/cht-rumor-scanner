import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { verifyEditorialRequest } from "@/lib/auth";

const MIME_MAP: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function GET(
  request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename.includes("..")) {
    return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
  }

  // Tip-line attachments (`tip-*`) are private to authenticated editors for victim safety
  if (filename.startsWith("tip-")) {
    const user = await verifyEditorialRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
  }

  const uploadDir = path.resolve(
    /*turbopackIgnore: true*/ process.env.UPLOAD_DIR ||
      path.join(process.cwd(), "data", "uploads")
  );
  const fullPath = path.resolve(/*turbopackIgnore: true*/ uploadDir, filename);
  if (!fullPath.startsWith(uploadDir + path.sep) || !fs.existsSync(/*turbopackIgnore: true*/ fullPath)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const ext = path.extname(filename).toLowerCase();
  const contentType = MIME_MAP[ext] || "application/octet-stream";
  const bytes = fs.readFileSync(/*turbopackIgnore: true*/ fullPath);

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": filename.startsWith("tip-")
        ? "private, no-store"
        : "public, max-age=3600",
    },
  });
}
