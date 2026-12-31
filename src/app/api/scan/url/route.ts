import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { analyzeClaimContent, analyzeUrlRisk } from "@/lib/hate-disinfo-detector";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";
import { stripHtmlToText } from "@/lib/sanitize";
import { safeFetchText, validatePublicUrl } from "@/lib/ssrf";
import { urlScanRequestSchema } from "@/lib/validation";

function matchMeta(html: string, pattern: RegExp): string {
  const m = pattern.exec(html);
  return m ? stripHtmlToText(m[1], 600) : "";
}

function extractMetaMap(html: string): Record<string, string> {
  const meta: Record<string, string> = {};
  const tagRegex = /<meta\s+[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(html)) !== null) {
    const tag = match[0];
    const nameMatch = /(?:property|name)=["']([^"']+)["']/i.exec(tag);
    const contentMatch = /content=["']([^"']*)["']/i.exec(tag);
    if (nameMatch && contentMatch) {
      const key = nameMatch[1].toLowerCase();
      if (!meta[key]) {
        meta[key] = stripHtmlToText(contentMatch[1], 600);
      }
    }
  }
  return meta;
}

function extractJsonLdBlocks(html: string): unknown[] {
  const blocks: unknown[] = [];
  const regex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null && blocks.length < 5) {
    try {
      blocks.push(JSON.parse(match[1].trim()));
    } catch {
      // Ignore malformed JSON-LD block
    }
  }
  return blocks;
}

async function lookupRdapDomain(hostname: string) {
  const cleanHost = hostname.toLowerCase().replace(/^www\./, "");
  // Heuristic eTLD+1 extraction (supports .com.bd / .org.bd / .gov.bd etc.)
  const parts = cleanHost.split(".");
  let rootDomain = cleanHost;
  if (parts.length > 2) {
    const lastTwo = parts.slice(-2).join(".");
    if (/^(com|org|net|gov|edu|ac)\.[a-z]{2}$/i.test(lastTwo) && parts.length >= 3) {
      rootDomain = parts.slice(-3).join(".");
    } else {
      rootDomain = lastTwo;
    }
  }

  try {
    const rdapUrl = `https://rdap.org/domain/${encodeURIComponent(rootDomain)}`;
    const res = await fetch(rdapUrl, {
      method: "GET",
      signal: AbortSignal.timeout(7_000),
      headers: { Accept: "application/rdap+json, application/json" },
    });
    if (!res.ok) {
      return {
        domain: rootDomain,
        available: false,
        note: `RDAP registry returned HTTP ${res.status} (some ccTLDs such as .bd do not publish public RDAP).`,
      };
    }
    const json = (await res.json()) as {
      ldhName?: string;
      status?: string[];
      events?: Array<{ eventAction?: string; eventDate?: string }>;
      entities?: Array<{ roles?: string[]; vcardArray?: [string, Array<[string, Record<string, unknown>, string, unknown]>] }>;
    };
    const events = Array.isArray(json.events) ? json.events : [];
    const registered = events.find((e) => e.eventAction === "registration")?.eventDate ?? null;
    const updated = events.find((e) => e.eventAction === "last changed")?.eventDate ?? null;
    const expires = events.find((e) => e.eventAction === "expiration")?.eventDate ?? null;
    let registrar = "";
    const regEntity = json.entities?.find((e) => e.roles?.includes("registrar"));
    const fnEntry = regEntity?.vcardArray?.[1]?.find((f) => f[0] === "fn");
    if (fnEntry && typeof fnEntry[3] === "string") {
      registrar = stripHtmlToText(fnEntry[3], 150);
    }

    let ageDays: number | null = null;
    if (registered && !Number.isNaN(Date.parse(registered))) {
      ageDays = Math.floor((Date.now() - Date.parse(registered)) / 86_400_000);
    }

    return {
      domain: json.ldhName || rootDomain,
      available: true,
      registeredAt: registered,
      updatedAt: updated,
      expiresAt: expires,
      ageDays,
      registrar: registrar || null,
      statuses: (json.status || []).slice(0, 6),
    };
  } catch (err) {
    return {
      domain: rootDomain,
      available: false,
      note: err instanceof Error ? err.message : "RDAP lookup timed out or unreachable.",
    };
  }
}

export async function POST(request: Request) {
  const ip = getClientIpFromHeaders(request.headers);
  const rl = checkRateLimit(`urlscan:${ip}`, 15, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "URL scan rate limit reached. Please wait and retry." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = urlScanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid http:// or https:// URL." }, { status: 400 });
  }

  const targetUrl = parsed.data.url;
  const check = await validatePublicUrl(targetUrl);
  if (!check.safe || !check.url) {
    return NextResponse.json(
      { error: `URL blocked by SSRF guard: ${check.reason}` },
      { status: 400 }
    );
  }

  try {
    const [fetchRes, rdap] = await Promise.all([
      safeFetchText(targetUrl, {
        timeoutMs: 10_000,
        maxBytes: 1.5 * 1024 * 1024,
        maxRedirects: 5,
      }),
      lookupRdapDomain(check.url.hostname),
    ]);

    const html = fetchRes.body;
    const title = matchMeta(html, /<title[^>]*>([\s\S]*?)<\/title>/i);
    const canonical = matchMeta(
      html,
      /<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i
    );
    const meta = extractMetaMap(html);
    const jsonLd = extractJsonLdBlocks(html);
    const htmlSha256 = crypto.createHash("sha256").update(html).digest("hex");

    const description = meta["description"] || meta["og:description"] || "";
    const ogTitle = meta["og:title"] || "";
    const urlRisk = analyzeUrlRisk(fetchRes.finalUrl);
    const contentRisk = analyzeClaimContent(
      `${title} ${ogTitle} ${description} ${meta["author"] || ""}`,
      { url: fetchRes.finalUrl }
    );

    return NextResponse.json({
      requestedUrl: targetUrl,
      finalUrl: fetchRes.finalUrl,
      status: fetchRes.status,
      contentType: fetchRes.contentType,
      redirectChain: fetchRes.redirectChain,
      byteLength: fetchRes.byteLength,
      truncated: fetchRes.truncated,
      htmlSha256,
      metadata: {
        title,
        canonical,
        description,
        ogTitle,
        ogSiteName: meta["og:site_name"] || "",
        ogImage: meta["og:image"] || "",
        ogType: meta["og:type"] || "",
        author: meta["author"] || meta["article:author"] || "",
        publishedTime:
          meta["article:published_time"] ||
          meta["og:article:published_time"] ||
          meta["date"] ||
          meta["pubdate"] ||
          "",
        modifiedTime:
          meta["article:modified_time"] ||
          meta["og:updated_time"] ||
          "",
      },
      jsonLd,
      rdap,
      urlRisk,
      contentRisk: {
        riskScore: contentRisk.riskScore,
        alertLevel: contentRisk.alertLevel,
        disorderType: contentRisk.disorderType,
        requiresAutoAlert: contentRisk.requiresAutoAlert,
        matchedTargets: contentRisk.matchedTargets,
        manipulationTactics: contentRisk.manipulationTactics,
        reasonsBn: contentRisk.reasonsBn,
        reasonsEn: contentRisk.reasonsEn,
      },
      archiveLinks: {
        waybackSave: `https://web.archive.org/save/${fetchRes.finalUrl}`,
        waybackLookup: `https://web.archive.org/web/*/${fetchRes.finalUrl}`,
        archiveToday: `https://archive.today/?run=1&url=${encodeURIComponent(fetchRes.finalUrl)}`,
        archiveTodayLookup: `https://archive.today/${fetchRes.finalUrl}`,
      },
      capturedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to inspect target URL.",
      },
      { status: 502 }
    );
  }
}
