import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";
import { aiAssistRequestSchema } from "@/lib/validation";

export async function GET() {
  return NextResponse.json({
    configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    model: process.env.GEMINI_MODEL || "gemini-helium",
  });
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        configured: false,
        error:
          "GEMINI_API_KEY is not set. Add GEMINI_API_KEY to .env.local to enable the optional server-side Gemini Verification Assistant. Tabs A–D remain fully functional without any key.",
      },
      { status: 503 }
    );
  }

  const ip = getClientIpFromHeaders(request.headers);
  const rl = checkRateLimit(`aiassist:${ip}`, 8, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "AI assistant rate limit reached. Please wait before retrying." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = aiAssistRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { claimText, district, language } = parsed.data;
  const model = process.env.GEMINI_MODEL || "gemini-helium";

  const prompt = `You are assisting a human fact-checking editor at CHT Rumor Scanner (serving Rangamati, Khagrachhari, Bandarban, and indigenous communities of Bangladesh).
NEVER declare a final verdict yourself — mark every unconfirmed fact with [Needs Verification].

Analyze this viral claim (district focus: ${district}, primary response language: ${language === "bn" ? "Bangla with English headings where helpful" : "English with Bangla search terms"}):

"""
${claimText}
"""

Use Google Search grounding where helpful, and output a clean, structured Markdown verification workspace with these exact sections:
1. **Atomic Checkable Assertions** — break the claim into numbered testable statements.
2. **Multilingual Reverse-Search Queries** — targeted queries in:
   - Bangla (বাংলা)
   - English
   - Burmese (မြန်မာ)
   - Thai (ไทย)
   - Hindi / Assamese (हिन्दी / অসমীয়া)
3. **Draft Rumor Scanner Fact File Entry** — structured with:
   - What is Being Claimed (যা প্রচার হচ্ছে)
   - Who is Spreading It (Social Media vs. News Outlets — mark [Needs Verification])
   - Fact / Verification Plan (ফ্যাক্ট — cite grounded search sources if found, else [Needs Verification])
   - Competing Perspectives / Right of Reply (note which official, local council, and regional perspectives must be contacted)
4. **Human Editor Verification Checklist** — concrete primary-source checks before any verdict can be assigned.`;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const interaction = await ai.interactions.create({
      model,
      input: prompt,
      tools: [{ type: "google_search" }],
    });

    const citations: Array<{ title?: string; url?: string }> = [];
    for (const step of interaction.steps ?? []) {
      if (step.type === "google_search_result" && Array.isArray((step as { result?: unknown[] }).result)) {
        for (const item of (step as { result: Array<Record<string, unknown>> }).result) {
          if (item.url) {
            citations.push({
              title: typeof item.title === "string" ? item.title : undefined,
              url: String(item.url),
            });
          }
        }
      }
    }

    return NextResponse.json({
      configured: true,
      model,
      draft: interaction.output_text || "",
      citations: citations.slice(0, 12),
      disclaimer:
        "AI-generated research scaffold only. Human editor verification and approval are mandatory before publishing any verdict.",
    });
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        error: err instanceof Error ? err.message : "Gemini API request failed.",
      },
      { status: 502 }
    );
  }
}
