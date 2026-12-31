import crypto from "node:crypto";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, getSqlite, schema } from "../src/db";

async function main() {
  getSqlite();
  let email = process.env.ADMIN_EMAIL || "";
  let password = process.env.ADMIN_PASSWORD || "";
  let name = process.env.ADMIN_NAME || "CHT Editorial Admin";

  if (!email || !password) {
    const rl = readline.createInterface({ input, output });
    try {
      if (!email) email = (await rl.question("Admin email: ")).trim();
      if (!name) name = (await rl.question("Display name: ")).trim() || "CHT Editorial Admin";
      if (!password) password = (await rl.question("Admin password (min 10 chars): ")).trim();
    } finally {
      rl.close();
    }
  }

  email = email.toLowerCase();
  if (!email.includes("@")) {
    throw new Error("Please provide a valid email address.");
  }
  if (password.length < 10) {
    throw new Error("Password must be at least 10 characters long.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  if (existing[0]) {
    await db
      .update(schema.users)
      .set({ passwordHash, name, role: "admin" })
      .where(eq(schema.users.id, existing[0].id));
    console.log(`Updated admin password for ${email}`);
  } else {
    await db.insert(schema.users).values({
      id: crypto.randomUUID(),
      email,
      name,
      role: "admin",
      passwordHash,
      createdAt: new Date().toISOString(),
    });
    console.log(`Created admin account: ${email}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Failed to create admin:", err instanceof Error ? err.message : err);
    process.exit(1);
  });
