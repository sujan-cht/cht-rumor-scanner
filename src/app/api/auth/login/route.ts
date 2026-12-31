import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildAdminSessionCookie,
  createAdminSessionToken,
  isPasswordAuthConfigured,
  verifyAdminPasswordCredentials,
  writeAuditLog,
} from "@/lib/auth";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().email().max(180),
  password: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  const ip = getClientIpFromHeaders(request.headers);
  const rl = checkRateLimit(`admin-login:${ip}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait 15 minutes and try again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid email address and password." },
      { status: 400 }
    );
  }

  if (!isPasswordAuthConfigured()) {
    return NextResponse.json(
      { error: "Password login not configured on server.", code: "TRY_FIREBASE" },
      { status: 503 }
    );
  }

  const user = verifyAdminPasswordCredentials(parsed.data.email, parsed.data.password);
  if (!user) {
    return NextResponse.json(
      { error: "Invalid email or password.", code: "INVALID_CREDENTIALS" },
      { status: 401 }
    );
  }

  const token = createAdminSessionToken(user);
  await writeAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: "ADMIN_LOGIN_PASSWORD",
    entityType: "auth",
    entityId: user.uid,
  });

  const res = NextResponse.json({ ok: true, user });
  res.headers.set("Set-Cookie", buildAdminSessionCookie(token, request));
  return res;
}
