import dns from "node:dns/promises";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata",
]);

function ipv4ToInt(ip: string): number {
  const parts = ip.split(".").map((p) => Number(p));
  return (((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0);
}

function inIpv4Cidr(ip: string, base: string, prefix: number): boolean {
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);
}

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "");
  const version = net.isIP(ip);
  if (version === 4) {
    return (
      inIpv4Cidr(ip, "0.0.0.0", 8) ||       // Current network
      inIpv4Cidr(ip, "10.0.0.0", 8) ||      // Private RFC1918
      inIpv4Cidr(ip, "100.64.0.0", 10) ||   // Carrier-grade NAT
      inIpv4Cidr(ip, "127.0.0.0", 8) ||     // Loopback
      inIpv4Cidr(ip, "169.254.0.0", 16) ||  // Link-local / cloud metadata
      inIpv4Cidr(ip, "172.16.0.0", 12) ||   // Private RFC1918
      inIpv4Cidr(ip, "192.0.0.0", 24) ||    // IETF protocol assignments
      inIpv4Cidr(ip, "192.0.2.0", 24) ||    // TEST-NET-1
      inIpv4Cidr(ip, "192.168.0.0", 16) ||  // Private RFC1918
      inIpv4Cidr(ip, "198.18.0.0", 15) ||   // Benchmarking
      inIpv4Cidr(ip, "198.51.100.0", 24) || // TEST-NET-2
      inIpv4Cidr(ip, "203.0.113.0", 24) ||  // TEST-NET-3
      inIpv4Cidr(ip, "224.0.0.0", 4) ||     // Multicast
      inIpv4Cidr(ip, "240.0.0.0", 4)        // Reserved / broadcast
    );
  }
  if (version === 6) {
    if (ip === "::" || ip === "::1") return true;
    // IPv4-mapped IPv6 address (::ffff:127.0.0.1 or ::ffff:7f00:1)
    if (ip.startsWith("::ffff:")) {
      const tail = ip.slice(7);
      if (net.isIPv4(tail)) return isPrivateOrReservedIp(tail);
      const hexParts = tail.split(":");
      if (hexParts.length === 2) {
        const hi = parseInt(hexParts[0], 16);
        const lo = parseInt(hexParts[1], 16);
        if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
          const mappedV4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
          return isPrivateOrReservedIp(mappedV4);
        }
      }
      return true;
    }
    const firstHextet = parseInt(ip.split(":")[0] || "0", 16);
    if (Number.isNaN(firstHextet)) return true;
    // Unique local fc00::/7 (fc00..fdff)
    if ((firstHextet & 0xfe00) === 0xfc00) return true;
    // Link-local fe80::/10 (fe80..febf)
    if ((firstHextet & 0xffc0) === 0xfe80) return true;
    // Multicast ff00::/8
    if ((firstHextet & 0xff00) === 0xff00) return true;
    return false;
  }
  return true;
}

export interface SsrfValidationResult {
  safe: boolean;
  url?: URL;
  reason?: string;
}

/**
 * Pure syntactic SSRF validation (safe for unit tests without DNS).
 */
export function validateUrlSyntax(rawUrl: string): SsrfValidationResult {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { safe: false, reason: "Invalid URL format." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { safe: false, reason: "Only http:// and https:// URLs are permitted." };
  }
  if (parsed.username || parsed.password) {
    return { safe: false, reason: "URLs containing embedded credentials are blocked." };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) {
    return { safe: false, reason: "Missing hostname." };
  }
  if (
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".arpa")
  ) {
    return { safe: false, reason: "Private or internal hostname is blocked." };
  }

  // Block integer / octal / hex obfuscated IPv4 literals (e.g., 2130706433, 0x7f000001)
  if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) {
    return { safe: false, reason: "Numeric IP literals are blocked." };
  }

  if (net.isIP(host) !== 0 && isPrivateOrReservedIp(host)) {
    return { safe: false, reason: "Private, loopback, or reserved IP address is blocked." };
  }

  // Block unusual internal ports while permitting standard web ports
  if (parsed.port && !["80", "443", "8080", "8443"].includes(parsed.port)) {
    return { safe: false, reason: `Port ${parsed.port} is not allowed for URL inspection.` };
  }

  return { safe: true, url: parsed };
}

/**
 * Full SSRF validation including DNS resolution against every returned IP.
 */
export async function validatePublicUrl(rawUrl: string): Promise<SsrfValidationResult> {
  const syntax = validateUrlSyntax(rawUrl);
  if (!syntax.safe || !syntax.url) return syntax;

  const host = syntax.url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) !== 0) {
    return isPrivateOrReservedIp(host)
      ? { safe: false, reason: "IP address resolves to a private/reserved network." }
      : syntax;
  }

  try {
    const records = await dns.lookup(host, { all: true, verbatim: true });
    if (records.length === 0) {
      return { safe: false, reason: "Hostname could not be resolved." };
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        return {
          safe: false,
          reason: `Hostname resolves to blocked internal IP (${rec.address}).`,
        };
      }
    }
    return syntax;
  } catch {
    return { safe: false, reason: "DNS lookup failed for target hostname." };
  }
}

export interface SafeFetchResult {
  finalUrl: string;
  status: number;
  contentType: string;
  redirectChain: Array<{ url: string; status: number }>;
  body: string;
  byteLength: number;
  truncated: boolean;
}

export interface SafeFetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  accept?: string;
  allowedContentTypes?: RegExp;
}

/**
 * Fetches a public URL with DNS SSRF checks on every redirect hop, strict timeout,
 * and streaming byte limit enforcement.
 */
export async function safeFetchText(
  rawUrl: string,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResult> {
  const {
    timeoutMs = 10_000,
    maxBytes = 2 * 1024 * 1024,
    maxRedirects = 5,
    accept = "text/html,application/xhtml+xml,application/xml,application/rss+xml,application/atom+xml,application/json;q=0.9,*/*;q=0.8",
    allowedContentTypes,
  } = options;

  let currentUrl = rawUrl;
  const redirectChain: Array<{ url: string; status: number }> = [];

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const check = await validatePublicUrl(currentUrl);
    if (!check.safe || !check.url) {
      throw new Error(check.reason || "Blocked URL");
    }

    const res = await fetch(check.url.toString(), {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "User-Agent": "CHTRumorScannerBot/1.0 (+https://github.com/sujan-cht/cht-rumor-scanner; editorial-verification)",
        Accept: accept,
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) {
        throw new Error(`Redirect (${res.status}) missing Location header`);
      }
      redirectChain.push({ url: check.url.toString(), status: res.status });
      currentUrl = new URL(loc, check.url).toString();
      continue;
    }

    const contentType = res.headers.get("content-type") || "application/octet-stream";
    if (allowedContentTypes && !allowedContentTypes.test(contentType)) {
      throw new Error(`Disallowed Content-Type: ${contentType}`);
    }

    const reader = res.body?.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    let truncated = false;

    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (total + value.byteLength > maxBytes) {
          const remaining = maxBytes - total;
          if (remaining > 0) {
            chunks.push(value.subarray(0, remaining));
            total += remaining;
          }
          truncated = true;
          await reader.cancel();
          break;
        }
        chunks.push(value);
        total += value.byteLength;
      }
    }

    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const body = new TextDecoder("utf-8", { fatal: false }).decode(merged);

    return {
      finalUrl: check.url.toString(),
      status: res.status,
      contentType,
      redirectChain,
      body,
      byteLength: total,
      truncated,
    };
  }

  throw new Error(`Exceeded maximum redirects (${maxRedirects})`);
}
