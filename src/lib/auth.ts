import crypto from "node:crypto";
import { getAdminAuth, getAdminDb } from "./firebase-admin";

export const ADMIN_EMAIL = "chakmalanguage.aca@gmail.com";

export interface EditorialUser {
  id: string;
  uid: string;
  email: string;
  name: string;
  role: "admin";
  emailVerified: boolean;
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
 * Verifies a Firebase Auth ID token via the Firebase Admin SDK.
 * Rejects unverified emails and enforces the single bootstrapped admin email.
 */
export async function verifyEditorialRequest(
  request?: Request
): Promise<EditorialUser | null> {
  const token = extractBearerToken(request);
  if (!token) return null;

  try {
    const decoded = await getAdminAuth().verifyIdToken(token);
    const email = (decoded.email || "").toLowerCase();
    if (!email || !decoded.email_verified || email !== ADMIN_EMAIL) {
      return null;
    }
    return {
      id: decoded.uid,
      uid: decoded.uid,
      email,
      name: decoded.name || email.split("@")[0],
      role: "admin",
      emailVerified: Boolean(decoded.email_verified),
    };
  } catch {
    return null;
  }
}

export async function requireEditorialSession(
  request?: Request
): Promise<{ ok: true; user: EditorialUser } | { ok: false; status: number; error: string }> {
  const token = extractBearerToken(request);
  if (!token) {
    return { ok: false, status: 401, error: "Sign in with Google to access editorial actions." };
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(token);
    const email = (decoded.email || "").toLowerCase();
    if (!decoded.email_verified || email !== ADMIN_EMAIL) {
      return {
        ok: false,
        status: 403,
        error: "This Google account is not authorized as an editorial administrator.",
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
        emailVerified: true,
      },
    };
  } catch {
    return { ok: false, status: 401, error: "Invalid or expired Firebase ID token." };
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
