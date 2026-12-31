import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, schema } from "@/db";
import { getSessionFromCookies } from "@/lib/auth";
import { runFeedScan } from "@/lib/feed-scanner";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";
import { validatePublicUrl } from "@/lib/ssrf";

const scanPostSchema = z.object({
  customUrl: z.string().trim().url().max(1500).optional().or(z.literal("")),
  sourceIds: z.array(z.string().trim()).max(20).optional(),
  persist: z.boolean().optional(),
  maxPerSource: z.number().int().min(5).max(40).default(20),
});

export async function GET() {
  const sources = await db.select().from(schema.feedSources).orderBy(schema.feedSources.name);
  const recentHits = await db
    .select()
    .from(schema.feedHits)
    .orderBy(desc(schema.feedHits.createdAt))
    .limit(80);
  const keywords = await db
    .select()
    .from(schema.riskKeywords)
    .where(eq(schema.riskKeywords.isActive, true));

  return NextResponse.json({
    sources,
    recentHits: recentHits.map((h) => ({
      ...h,
      matchedDistricts: JSON.parse(h.matchedDistrictsJson || "[]"),
      matchedKeywords: JSON.parse(h.matchedKeywordsJson || "[]"),
      riskFlags: JSON.parse(h.riskFlagsJson || "[]"),
    })),
    keywordCount: keywords.length,
  });
}

export async function POST(request: Request) {
  const ip = getClientIpFromHeaders(request.headers);
  const rl = checkRateLimit(`feedscan:${ip}`, 10, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Feed scan rate limit reached. Please wait a few minutes." },
      { status: 429 }
    );
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = scanPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid scan options.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  if (parsed.data.customUrl) {
    const check = await validatePublicUrl(parsed.data.customUrl);
    if (!check.safe) {
      return NextResponse.json(
        { error: `Custom feed URL blocked: ${check.reason}` },
        { status: 400 }
      );
    }
  }

  // Only allow persisting hits to SQLite for authenticated editors or valid cron Bearer secret
  let allowPersist = false;
  if (parsed.data.persist) {
    const authHeader = request.headers.get("authorization") || "";
    const cronSecret = process.env.SCAN_CRON_SECRET || "";
    if (cronSecret && authHeader.startsWith("Bearer ")) {
      const provided = authHeader.slice(7);
      const a = Buffer.from(provided);
      const b = Buffer.from(cronSecret);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        allowPersist = true;
      }
    }
    if (!allowPersist) {
      const user = await getSessionFromCookies();
      if (user) allowPersist = true;
    }
  }

  const result = await runFeedScan({
    customUrl: parsed.data.customUrl || undefined,
    sourceIds: parsed.data.sourceIds,
    persist: allowPersist,
    maxPerSource: parsed.data.maxPerSource,
  });

  return NextResponse.json({
    ...result,
    persisted: allowPersist,
  });
}
