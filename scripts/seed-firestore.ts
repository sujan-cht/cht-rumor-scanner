import { DEFAULT_FEED_SOURCES, DEFAULT_RISK_KEYWORDS } from "../src/lib/default-feeds";
import { getAdminDb } from "../src/lib/firebase-admin";
import {
  REAL_EVIDENCE_ITEMS,
  REAL_FACT_CHECKS,
  REAL_FACT_FILE_ITEMS,
  REAL_FACT_FILES,
  REAL_INVESTIGATIONS,
  isDemoRecord,
} from "../src/lib/real-cht-data";
import { normalizeText } from "../src/lib/text-similarity";

async function purgeDemoDocs(db: FirebaseFirestore.Firestore, collectionName: string) {
  const snap = await db.collection(collectionName).get();
  let removed = 0;
  for (const doc of snap.docs) {
    const data = doc.data() as {
      slug?: string;
      titleBn?: string;
      titleEn?: string;
      isDemoTemplate?: boolean;
    };
    if (isDemoRecord({ id: doc.id, ...data })) {
      await doc.ref.delete();
      removed += 1;
    }
  }
  return removed;
}

async function main() {
  const db = getAdminDb();
  const now = new Date().toISOString();

  // 1. Remove any demo/template entries from editorial collections
  const removedFc = await purgeDemoDocs(db, "fact_checks");
  const removedFf = await purgeDemoDocs(db, "fact_files");
  const removedInv = await purgeDemoDocs(db, "investigations");
  console.log(
    `Purged demo docs — fact_checks: ${removedFc}, fact_files: ${removedFf}, investigations: ${removedInv}`
  );

  // 2. Clean orphaned demo fact_file_items if present
  const ffItemsSnap = await db.collection("fact_file_items").get();
  let removedFfi = 0;
  for (const doc of ffItemsSnap.docs) {
    const d = doc.data() as { factFileId?: string };
    if ((d.factFileId || "").startsWith("ff-demo-") || doc.id.startsWith("ffi-demo-")) {
      await doc.ref.delete();
      removedFfi += 1;
    }
  }
  if (removedFfi > 0) console.log(`Purged ${removedFfi} demo fact_file_items.`);

  // 3. Seed verified real CHT fact-checks, fact-files, items, evidence, and investigations
  for (const fc of REAL_FACT_CHECKS) {
    await db.collection("fact_checks").doc(fc.id).set(fc, { merge: true });
  }
  console.log(`Upserted ${REAL_FACT_CHECKS.length} verified real fact_checks.`);

  for (const ff of REAL_FACT_FILES) {
    await db.collection("fact_files").doc(ff.id).set(ff, { merge: true });
  }
  console.log(`Upserted ${REAL_FACT_FILES.length} verified real fact_files.`);

  for (const item of REAL_FACT_FILE_ITEMS) {
    await db.collection("fact_file_items").doc(item.id).set(item, { merge: true });
  }
  console.log(`Upserted ${REAL_FACT_FILE_ITEMS.length} verified real fact_file_items.`);

  for (const ev of REAL_EVIDENCE_ITEMS) {
    await db.collection("evidence_items").doc(ev.id).set(ev, { merge: true });
  }
  console.log(`Upserted ${REAL_EVIDENCE_ITEMS.length} source evidence_items.`);

  for (const inv of REAL_INVESTIGATIONS) {
    await db.collection("investigations").doc(inv.id).set(inv, { merge: true });
  }
  console.log(`Upserted ${REAL_INVESTIGATIONS.length} real i-Unit/research investigations.`);

  // 4. Seed default RSS/GDELT feeds & normalized risk keywords
  for (const feed of DEFAULT_FEED_SOURCES) {
    await db
      .collection("feed_sources")
      .doc(feed.id)
      .set({ ...feed, createdAt: now }, { merge: true });
  }
  console.log(`Ensured ${DEFAULT_FEED_SOURCES.length} default feed_sources.`);

  for (const kw of DEFAULT_RISK_KEYWORDS) {
    await db
      .collection("risk_keywords")
      .doc(kw.id)
      .set(
        {
          ...kw,
          normalizedTerm: normalizeText(kw.term),
          isActive: true,
          createdAt: now,
        },
        { merge: true }
      );
  }
  console.log(`Ensured ${DEFAULT_RISK_KEYWORDS.length} default risk_keywords.`);
  console.log("Firestore real-data seeding complete.");
}

main().catch((err) => {
  console.error("Seed error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
