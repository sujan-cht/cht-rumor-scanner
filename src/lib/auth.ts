import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getAdminAuth, getAdminDb, hasAdminCredentials } from "./firebase-admin";
import { appendLocalAuditLog } from "./local-store";

export const ADMIN_EMAIL = "chakmalanguage.aca@gmail.com";
export const ADMIN_SESSION_COOKIE = "cht_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface EditorialUser {
  id: string;
  uid: string;
  email: string;
  name: string;
  role: "admin";
  emailVerified: boolean;
  authMethod: "password" | "firebase";
}

interface LocalAdminAuthFile {
  email: string;
  passwordHash: string;
  sessionSecret?: string;
  name?: string;
  updatedAt: string;
}

function getDataDir(): string {
  return path.join(process.cwd(), "data");
}

function getLocalAuthPath(): string {
  return path.join(getDataDir(), "cpanel-admin-auth.json");
}

function getSessionSecretPath(): string {
  return path.join(getDataDir(), "cpanel-session-secret.key");
}

let cachedSecret: string | null = null;

function getSessionSecret(): string {
  const fromEnv = process.env.ADMIN_SESSION_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  if (cachedSecret) return cachedSecret;

  const localAuth = readLocalAdminAuth();
  if (localAuth?.sessionSecret && localAuth.sessionSecret.length >= 16) {
    cachedSecret = localAuth.sessionSecret;
    return cachedSecret;
  }

  const keyFile = getSessionSecretPath();
  try {
    if (fs.existsSync(keyFile)) {
      const existing = fs.readFileSync(keyFile, "utf8").trim();
      if (existing.length >= 32) {
        cachedSecret = existing;
        return cachedSecret;
      }
    }
    fs.mkdirSync(getDataDir(), { recursive: true });
    const generated = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(keyFile, generated, { encoding: "utf8", mode: 0o600 });
    cachedSecret = generated;
    return cachedSecret;
  } catch {
    cachedSecret = crypto.randomBytes(32).toString("hex");
    return cachedSecret;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPasswordHash(password: string, storedHash: string): boolean {
  if (!storedHash.startsWith("scrypt:")) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3) return false;
  const [, salt, hexDigest] = parts;
  if (!salt || !hexDigest) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hexDigest, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function readLocalAdminAuth(): LocalAdminAuthFile | null {
  try {
    const p = getLocalAuthPath();
    if (!fs.existsSync(p)) return null;
    const parsed = JSON.parse(fs.readFileSync(p, "utf8")) as Partial<LocalAdminAuthFile>;
    if (!parsed.email || !parsed.passwordHash) return null;
    return {
      email: parsed.email.toLowerCase().trim(),
      passwordHash: parsed.passwordHash,
      sessionSecret: parsed.sessionSecret,
      name: parsed.name,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveLocalAdminAuth(params: {
  email: string;
  passwordHash: string;
  name?: string;
}): void {
  const dir = getDataDir();
  fs.mkdirSync(dir, { recursive: true });
  const existing = readLocalAdminAuth();
  const payload: LocalAdminAuthFile = {
    email: params.email.toLowerCase().trim(),
    passwordHash: params.passwordHash,
    sessionSecret: existing?.sessionSecret || process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
    name: params.name || existing?.name || "Editorial Admin",
    updatedAt: new Date().toISOString(),
  };
  const p = getLocalAuthPath();
  const tmp = `${p}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), { encoding: "utf8", mode: 0o600 });
  fs.renameSync(tmp, p);
  cachedSecret = payload.sessionSecret || null;
}

export function getAllowedAdminEmails(): string[] {
  const set = new Set<string>([ADMIN_EMAIL.toLowerCase()]);
  const envEmail = process.env.ADMIN_LOGIN_EMAIL?.trim().toLowerCase();
  if (envEmail) set.add(envEmail);
  const localAuth = readLocalAdminAuth();
  if (localAuth?.email) set.add(localAuth.email.toLowerCase());
  return [...set];
}

export function isPasswordAuthConfigured(): boolean {
  return Boolean(
    readLocalAdminAuth()?.passwordHash ||
      process.env.ADMIN_PASSWORD_HASH?.trim() ||
      process.env.ADMIN_LOGIN_PASSWORD?.trim()
  );
}

/**
 * Verifies email + password against local scrypt auth file (priority so in-app
 * password changes take effect immediately), then env `ADMIN_PASSWORD_HASH`,
 * then env `ADMIN_LOGIN_PASSWORD` using constant-time comparison.
 */
export function verifyAdminPasswordCredentials(
  emailInput: string,
  passwordInput: string
): EditorialUser | null {
  const email = emailInput.trim().toLowerCase();
  const password = passwordInput;
  if (!email || !password) return null;

  const localAuth = readLocalAdminAuth();
  if (localAuth) {
    const emailMatch = email === localAuth.email.toLowerCase();
    const passMatch = verifyPasswordHash(password, localAuth.passwordHash);
    if (emailMatch && passMatch) {
      return {
        id: `admin-${crypto.createHash("sha256").update(email).digest("hex").slice(0, 12)}`,
        uid: `admin-${crypto.createHash("sha256").update(email).digest("hex").slice(0, 12)}`,
        email,
        name: localAuth.name || email.split("@")[0],
        role: "admin",
        emailVerified: true,
        authMethod: "password",
      };
    }
    // If localAuth exists, only trust env override if email explicitly matches env
    // and password matches env hash, so changing password locally actually revokes old hash.
    return null;
  }

  const configuredEmail = (process.env.ADMIN_LOGIN_EMAIL || ADMIN_EMAIL).trim().toLowerCase();
  if (email !== configuredEmail) return null;

  const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (envHash) {
    if (verifyPasswordHash(password, envHash)) {
      const uid = `admin-${crypto.createHash("sha256").update(email).digest("hex").slice(0, 12)}`;
      return {
        id: uid,
        uid,
        email,
        name: email.split("@")[0],
        role: "admin",
        emailVerified: true,
        authMethod: "password",
      };
    }
    return null;
  }

  const envPlain = process.env.ADMIN_LOGIN_PASSWORD?.trim();
  if (envPlain) {
    const a = crypto.createHash("sha256").update(password).digest();
    const b = crypto.createHash("sha256").update(envPlain).digest();
    if (crypto.timingSafeEqual(a, b)) {
      const uid = `admin-${crypto.createHash("sha256").update(email).digest("hex").slice(0, 12)}`;
      return {
        id: uid,
        uid,
        email,
        name: email.split("@")[0],
        role: "admin",
        emailVerified: true,
        authMethod: "password",
      };
    }
  }

  return null;
}

export function createAdminSessionToken(user: EditorialUser): string {
  const payload = {
    uid: user.uid,
    email: user.email,
    name: user.name,
    role: "admin" as const,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function buildAdminSessionCookie(token: string, request?: Request): string {
  const forwardedProto = request?.headers.get("x-forwarded-proto") || "";
  const isHttps =
    process.env.NODE_ENV === "production" ||
    forwardedProto.includes("https") ||
    (request?.url || "").startsWith("https://");
  const parts = [
    `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(token)}`,
    `Path=/`,
    `HttpOnly`,
    `SameSite=Lax`,
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}

export function buildClearAdminSessionCookie(request?: Request): string {
  const isHttps =
    process.env.NODE_ENV === "production" ||
    (request?.headers.get("x-forwarded-proto") || "").includes("https") ||
    (request?.url || "").startsWith("https://");
  return [
    `${ADMIN_SESSION_COOKIE}=`,
    `Path=/`,
    `HttpOnly`,
    `SameSite=Lax`,
    `Max-Age=0`,
    ...(isHttps ? ["Secure"] : []),
  ].join("; ");
}

function parseCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

function verifyAdminSessionToken(token: string | null): EditorialUser | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot === -1) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(body)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      uid?: string;
      email?: string;
      name?: string;
      role?: string;
      exp?: number;
    };
    if (!payload.email || payload.role !== "admin" || !payload.exp) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return {
      id: payload.uid || "admin",
      uid: payload.uid || "admin",
      email: payload.email,
      name: payload.name || payload.email.split("@")[0],
      role: "admin",
      emailVerified: true,
      authMethod: "password",
    };
  } catch {
    return null;
  }
}

function isSameOriginMutation(request: Request): boolean {
  const method = (request.method || "GET").toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function hashIpForPrivacy(ip: string): string {
  const secret = process.env.IP_HASH_SECRET || "cht-rumor-scanner-ip-salt";
  return crypto.createHmac("sha256", secret).update(ip).digest("hex").slice(0, 24);
}

function extractBearerToken(request?: Request): string | null {
  if (!request) return null;
  const header = request.headers.get("authorization") || "";
  if (header.toLowerCase().startsWith("bearer ")) {
    const tok = header.slice(7).trim();
    return tok || null;
  }
  return null;
}

/**
 * Verifies either an HttpOnly HMAC-signed admin session cookie (Email/Password login)
 * OR a Firebase Auth ID token (Google Sign-In / Firebase Email+Password Auth).
 */
export async function verifyEditorialRequest(
  request?: Request
): Promise<EditorialUser | null> {
  if (!request) return null;

  const cookieTok = parseCookieValue(request.headers.get("cookie"), ADMIN_SESSION_COOKIE);
  const cookieUser = verifyAdminSessionToken(cookieTok);
  if (cookieUser) {
    if (!isSameOriginMutation(request)) return null;
    return cookieUser;
  }

  const token = extractBearerToken(request);
  if (!token) return null;

  try {
    const decoded = await getAdminAuth().verifyIdToken(token);
    const email = (decoded.email || "").toLowerCase();
    const allowed = getAllowedAdminEmails();
    const isPasswordProvider = decoded.firebase?.sign_in_provider === "password";
    if (!email || !allowed.includes(email) || (!decoded.email_verified && !isPasswordProvider)) {
      return null;
    }
    return {
      id: decoded.uid,
      uid: decoded.uid,
      email,
      name: decoded.name || email.split("@")[0],
      role: "admin",
      emailVerified: Boolean(decoded.email_verified || isPasswordProvider),
      authMethod: "firebase",
    };
  } catch {
    return null;
  }
}

export async function requireEditorialSession(
  request?: Request
): Promise<{ ok: true; user: EditorialUser } | { ok: false; status: number; error: string }> {
  if (!request) {
    return { ok: false, status: 401, error: "Authentication required." };
  }

  const cookieTok = parseCookieValue(request.headers.get("cookie"), ADMIN_SESSION_COOKIE);
  if (cookieTok) {
    const cookieUser = verifyAdminSessionToken(cookieTok);
    if (cookieUser) {
      if (!isSameOriginMutation(request)) {
        return { ok: false, status: 403, error: "Cross-origin request rejected." };
      }
      return { ok: true, user: cookieUser };
    }
  }

  const token = extractBearerToken(request);
  if (!token) {
    return { ok: false, status: 401, error: "Sign in with email/password or Google to access editorial actions." };
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(token);
    const email = (decoded.email || "").toLowerCase();
    const allowed = getAllowedAdminEmails();
    const isPasswordProvider = decoded.firebase?.sign_in_provider === "password";
    if (!allowed.includes(email) || (!decoded.email_verified && !isPasswordProvider)) {
      return {
        ok: false,
        status: 403,
        error: "This account is not authorized as an editorial administrator.",
      };
    }
    return {
      ok: true,
      user: {
        id: decoded.uid,
        uid: decoded.uid,
        email,
        name: decoded.name || email.split("@")[0],
        role: "admin",
        emailVerified: Boolean(decoded.email_verified || isPasswordProvider),
        authMethod: "firebase",
      },
    };
  } catch {
    return { ok: false, status: 401, error: "Invalid or expired session token." };
  }
}

export async function writeAuditLog(params: {
  userId?: string | null;
  userEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
}) {
  if (!hasAdminCredentials()) {
    try {
      appendLocalAuditLog(params);
    } catch {
      // ignore if read-only
    }
    return;
  }
  const id = crypto.randomUUID();
  await getAdminDb().collection("audit_logs").doc(id).set({
    id,
    userId: params.userId ?? null,
    userEmail: params.userEmail,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    detailsJson: JSON.stringify(params.details ?? {}),
    createdAt: new Date().toISOString(),
  });
}
