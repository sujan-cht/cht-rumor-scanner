import { NextResponse } from "next/server";
import { buildClearAdminSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  const res = NextResponse.json({ ok: true });
  res.headers.set("Set-Cookie", buildClearAdminSessionCookie(request));
  return res;
}
