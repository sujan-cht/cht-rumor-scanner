import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { db, schema } from "@/db";

export const SESSION_COOKIE_NAME =
  process.env.NODE_ENV === "production" &&
  process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://")
    ? "__Host-cht_session"
    : "cht_session";

export const CSRF_COOKIE_NAME = "cht_csrf";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "editor" | "reviewer";
  csrfToken: string;
  sessionId: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function hashIpForPrivacy(ip: string): string {
  const secret = process.env.IP_HASH_SECRET || "cht-local-dev-ephemeral-salt";
  return crypto.createHmac("sha256", secret).update(ip).digest("hex").slice(0, 24);
}

export async function createSession(userId: string): Promise<{
  rawToken: string;
  csrfToken: string;
  expiresAt: Date;
}> {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const csrfToken = crypto.randomBytes(24).toString("base64url");
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(schema.sessions).values({
    id: crypto.randomUUID(),
    tokenHash,
    userId,
    csrfToken,
    expiresAt: expiresAt.toISOString(),
    createdAt: new Date().toISOString(),
  });

  return { rawToken, csrfToken, expiresAt };
}

export function buildSessionCookieOptions(expiresAt: Date, httpOnly = true) {
  const isHttpsProd =
    process.env.NODE_ENV === "production" &&
    Boolean(process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://"));

  return {
    httpOnly,
    sameSite: "lax" as const,
    secure: isHttpsProd,
    path: "/",
    expires: expiresAt,
  };
}

export async function getSessionFromCookies(): Promise<SessionUser | null> {
  const jar = await cookies();
  const rawToken =
    jar.get(SESSION_COOKIE_NAME)?.value ||
    jar.get("cht_session")?.value ||
    jar.get("__Host-cht_session")?.value;

  if (!rawToken) return null;
  const tokenHash = sha256Hex(rawToken);
  const nowIso = new Date().toISOString();

  const rows = await db
    .select({
      sessionId: schema.sessions.id,
      csrfToken: schema.sessions.csrfToken,
      id: schema.users.id,
      email: schema.users.email,
      name: schema.users.name,
      role: schema.users.role,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
    .where(
      and(
        eq(schema.sessions.tokenHash, tokenHash),
        gt(schema.sessions.expiresAt, nowIso)
      )
    )
    .limit(1);

  if (!rows[0]) return null;
  return {
    ...rows[0],
    role: (rows[0].role as SessionUser["role"]) || "editor",
  };
}

export async function destroyCurrentSession(): Promise<void> {
  const jar = await cookies();
  const rawToken =
    jar.get(SESSION_COOKIE_NAME)?.value ||
    jar.get("cht_session")?.value ||
    jar.get("__Host-cht_session")?.value;
  if (!rawToken) return;
  await db
    .delete(schema.sessions)
    .where(eq(schema.sessions.tokenHash, sha256Hex(rawToken)));
}

/**
 * Verifies CSRF token from header matches the authenticated session's CSRF token
 * and validates same-origin Referer/Origin on mutating requests.
 */
export function verifyCsrfRequest(request: Request, session: SessionUser): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) return false;
    } catch {
      return false;
    }
  }
  const headerToken = request.headers.get("x-csrf-token");
  if (!headerToken) return false;
  try {
    const a = Buffer.from(headerToken);
    const b = Buffer.from(session.csrfToken);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function requireEditorialSession(
  request?: Request,
  allowedRoles: Array<SessionUser["role"]> = ["admin", "editor", "reviewer"]
): Promise<{ ok: true; user: SessionUser } | { ok: false; status: number; error: string }> {
  const user = await getSessionFromCookies();
  if (!user) {
    return { ok: false, status: 401, error: "Authentication required." };
  }
  if (!allowedRoles.includes(user.role)) {
    return { ok: false, status: 403, error: "Insufficient editorial permissions." };
  }
  if (request && ["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
    if (!verifyCsrfRequest(request, user)) {
      return { ok: false, status: 403, error: "Invalid or missing CSRF token." };
    }
  }
  return { ok: true, user };
}

export async function writeAuditLog(params: {
  userId?: string | null;
  userEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
}) {
  await db.insert(schema.auditLogs).values({
    id: crypto.randomUUID(),
    userId: params.userId ?? null,
    userEmail: params.userEmail,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    detailsJson: JSON.stringify(params.details ?? {}),
    createdAt: new Date().toISOString(),
  });
}
