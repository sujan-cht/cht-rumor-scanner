import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildAdminSessionCookie,
  createAdminSessionToken,
  hashPassword,
  requireEditorialSession,
  saveLocalAdminAuth,
  verifyAdminPasswordCredentials,
  writeAuditLog,
} from "@/lib/auth";

const changeSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newEmail: z.string().email().max(180).optional(),
  newPassword: z.string().min(8).max(200),
  name: z.string().trim().min(1).max(100).optional(),
});

export async function POST(request: Request) {
  const auth = await requireEditorialSession(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = changeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "New password must be at least 8 characters long.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  // Require current password verification when signed in via password session
  if (auth.user.authMethod === "password") {
    const valid = verifyAdminPasswordCredentials(auth.user.email, parsed.data.currentPassword);
    if (!valid) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 403 });
    }
  }

  const nextEmail = (parsed.data.newEmail || auth.user.email).trim().toLowerCase();
  const nextName = parsed.data.name || auth.user.name;
  const passwordHash = hashPassword(parsed.data.newPassword);

  try {
    saveLocalAdminAuth({ email: nextEmail, passwordHash, name: nextName });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Failed to save updated credentials: ${err.message}`
            : "Failed to save updated credentials.",
      },
      { status: 500 }
    );
  }

  const nextUser = {
    ...auth.user,
    email: nextEmail,
    name: nextName,
    authMethod: "password" as const,
  };
  await writeAuditLog({
    userId: auth.user.id,
    userEmail: nextEmail,
    action: "ADMIN_CREDENTIALS_UPDATED",
    entityType: "auth",
    entityId: auth.user.uid,
    details: { emailChanged: nextEmail !== auth.user.email },
  });

  const token = createAdminSessionToken(nextUser);
  const res = NextResponse.json({ ok: true, user: nextUser });
  res.headers.set("Set-Cookie", buildAdminSessionCookie(token, request));
  return res;
}
