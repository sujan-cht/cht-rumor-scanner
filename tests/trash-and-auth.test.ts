import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  hashPassword,
  saveLocalAdminAuth,
  verifyAdminPasswordCredentials,
  verifyPasswordHash,
} from "../src/lib/auth";
import { VERDICTS } from "../src/lib/constants";
import {
  deleteLocalEntityPermanently,
  emptyLocalTrash,
  listLocalTrashItems,
  readLocalStore,
  restoreLocalEntity,
  trashLocalEntity,
} from "../src/lib/local-store";
import {
  REAL_EVIDENCE_ITEMS,
  REAL_FACT_CHECKS,
  REAL_FACT_FILES,
  REAL_INVESTIGATIONS,
  isDemoRecord,
  isTrashedRecord,
} from "../src/lib/real-cht-data";

describe("real verified CHT dataset integrity", () => {
  it("contains zero demo records across fact-checks, fact-files, and investigations", () => {
    expect(REAL_FACT_CHECKS.length).toBeGreaterThanOrEqual(10);
    expect(REAL_FACT_FILES.length).toBeGreaterThanOrEqual(3);
    expect(REAL_INVESTIGATIONS.length).toBeGreaterThanOrEqual(2);

    for (const fc of REAL_FACT_CHECKS) {
      expect(isDemoRecord(fc)).toBe(false);
      expect(Object.keys(VERDICTS)).toContain(fc.verdict);
      expect(fc.status).toBe("published");
    }
    for (const ff of REAL_FACT_FILES) {
      expect(isDemoRecord(ff)).toBe(false);
      expect(ff.status).toBe("published");
    }
    for (const inv of REAL_INVESTIGATIONS) {
      expect(isDemoRecord(inv)).toBe(false);
    }
  });

  it("links every real fact-check to a verified HTTPS primary source URL", () => {
    const evByFc = new Set(REAL_EVIDENCE_ITEMS.map((e) => e.factCheckId));
    for (const fc of REAL_FACT_CHECKS) {
      expect(evByFc.has(fc.id)).toBe(true);
    }
    for (const ev of REAL_EVIDENCE_ITEMS) {
      expect(ev.originalUrl?.startsWith("https://")).toBe(true);
      expect(ev.sha256).toMatch(/^[a-f0-9]{64}$/);
    }
  });
});

describe("trash, restore, and password auth", () => {
  const originalCwd = process.cwd();
  let tmpDir = "";

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cht-scanner-test-"));
    process.chdir(tmpDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("soft-deletes real fact-check to Trash, restores original status, and supports permanent delete", () => {
    const initial = readLocalStore();
    const target = initial.factChecks[0];
    expect(isTrashedRecord(target)).toBe(false);

    const trashed = trashLocalEntity("fact_check", target.id, "admin@test.local");
    expect(trashed.ok).toBe(true);
    expect(trashed.previousStatus).toBe("published");

    const afterTrash = readLocalStore();
    const trashedItem = afterTrash.factChecks.find((f) => f.id === target.id)!;
    expect(isTrashedRecord(trashedItem)).toBe(true);
    expect(listLocalTrashItems().some((t) => t.id === target.id)).toBe(true);

    const restored = restoreLocalEntity("fact_check", target.id);
    expect(restored.ok).toBe(true);
    expect(restored.restoredStatus).toBe("published");

    const afterRestore = readLocalStore();
    const restoredItem = afterRestore.factChecks.find((f) => f.id === target.id)!;
    expect(isTrashedRecord(restoredItem)).toBe(false);
    expect(restoredItem.status).toBe("published");

    trashLocalEntity("fact_check", target.id, "admin@test.local");
    expect(emptyLocalTrash("fact_check")).toBe(1);
    expect(readLocalStore().factChecks.some((f) => f.id === target.id)).toBe(false);
  });

  it("supports permanent delete directly from local store", () => {
    const target = readLocalStore().factFiles[0];
    const del = deleteLocalEntityPermanently("fact_file", target.id);
    expect(del.ok).toBe(true);
    expect(readLocalStore().factFiles.some((f) => f.id === target.id)).toBe(false);
  });

  it("hashes and verifies admin passwords securely via scrypt", () => {
    const hash = hashPassword("StrongPass#2026!");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(verifyPasswordHash("StrongPass#2026!", hash)).toBe(true);
    expect(verifyPasswordHash("WrongPassword", hash)).toBe(false);

    saveLocalAdminAuth({
      email: "admin@chtrumorscanner.org",
      passwordHash: hash,
      name: "Test Admin",
    });

    const okUser = verifyAdminPasswordCredentials("admin@chtrumorscanner.org", "StrongPass#2026!");
    expect(okUser?.email).toBe("admin@chtrumorscanner.org");
    expect(okUser?.authMethod).toBe("password");
    expect(verifyAdminPasswordCredentials("admin@chtrumorscanner.org", "bad")).toBeNull();
    expect(verifyAdminPasswordCredentials("other@example.com", "StrongPass#2026!")).toBeNull();
  });
});
