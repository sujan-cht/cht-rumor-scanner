import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import {
  CSRF_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  buildSessionCookieOptions,
  createSession,
  verifyPassword,
  writeAuditLog,
} from "@/lib/auth";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIpFromHeaders(request.headers);
  const rl = checkRateLimit(`login:${ip}`, 12, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait and try again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid email and password." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const rows = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  const user = rows[0];
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  const { rawToken, csrfToken, expiresAt } = await createSession(user.id);
  await writeAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: "LOGIN_SUCCESS",
    entityType: "session",
    entityId: user.id,
  });

  const res = NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    csrfToken,
  });

  res.cookies.set(SESSION_COOKIE_NAME, rawToken, buildSessionCookieOptions(expiresAt, true));
  res.cookies.set(CSRF_COOKIE_NAME, csrfToken, buildSessionCookieOptions(expiresAt, false));
  return res;
}
