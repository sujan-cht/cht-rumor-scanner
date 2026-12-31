import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import { ensureSchema } from "./init";

const dbPath =
  process.env.DATABASE_URL?.replace(/^file:/, "") ||
  path.join(process.cwd(), "data", "cht-rumor-scanner.db");

const globalForDb = globalThis as unknown as {
  __chtSqlite?: Database.Database;
  __chtDrizzle?: BetterSQLite3Database<typeof schema>;
};

export function getSqlite(): Database.Database {
  if (!globalForDb.__chtSqlite) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const sqlite = new Database(dbPath);
    ensureSchema(sqlite);
    globalForDb.__chtSqlite = sqlite;
  }
  return globalForDb.__chtSqlite;
}

export function getDb(): BetterSQLite3Database<typeof schema> {
  if (!globalForDb.__chtDrizzle) {
    globalForDb.__chtDrizzle = drizzle(getSqlite(), { schema });
  }
  return globalForDb.__chtDrizzle;
}

export const db = getDb();
export { schema };
