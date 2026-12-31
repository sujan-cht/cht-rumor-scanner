import { NextResponse } from "next/server";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const ip = getClientIpFromHeaders(request.headers);
  const rl = checkRateLimit(`fcapi:${ip}`, 20, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  const apiKey = process.env.GOOGLE_FACTCHECK_API_KEY?.trim();
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();
  const languageCode = (searchParams.get("lang") || "").trim();

  if (!apiKey) {
    return NextResponse.json({
      configured: false,
      claims: [],
      message:
        "GOOGLE_FACTCHECK_API_KEY is not configured. Add it to .env.local to query Google Fact Check Tools API.",
    });
  }

  if (!query || query.length < 2) {
    return NextResponse.json({ configured: true, claims: [] });
  }

  try {
    const endpoint = new URL("https://factchecktools.googleapis.com/v1alpha1/claims:search");
    endpoint.searchParams.set("query", query);
    endpoint.searchParams.set("key", apiKey);
    endpoint.searchParams.set("pageSize", "15");
    if (languageCode === "bn" || languageCode === "en") {
      endpoint.searchParams.set("languageCode", languageCode);
    }

    const res = await fetch(endpoint.toString(), {
      signal: AbortSignal.timeout(10_000),
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      return NextResponse.json(
        { configured: true, error: `Fact Check API returned HTTP ${res.status}`, claims: [] },
        { status: 502 }
      );
    }

    const data = (await res.json()) as { claims?: unknown[] };
    return NextResponse.json({
      configured: true,
      query,
      claims: Array.isArray(data.claims) ? data.claims : [],
    });
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        error: err instanceof Error ? err.message : "Failed to reach Fact Check API.",
        claims: [],
      },
      { status: 502 }
    );
  }
}
