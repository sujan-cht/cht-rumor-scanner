import { getSqlite } from "../src/db";
import { runFeedScan } from "../src/lib/feed-scanner";

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  getSqlite();
  console.log(`Running CHT feed scan (${dryRun ? "dry-run" : "persist to DB"})...`);
  const result = await runFeedScan({ persist: !dryRun, maxPerSource: 20 });

  console.log(`Scanned ${result.sourceReports.length} sources at ${result.scannedAt}`);
  for (const r of result.sourceReports) {
    console.log(
      ` - [${r.ok ? "OK" : "ERR"}] ${r.name}: ${r.ok ? `${r.itemCount} items` : r.error}`
    );
  }
  console.log(`Total deduplicated hits: ${result.hits.length}`);
  console.log(`Narrative clusters: ${result.clusters.length} (spikes: ${result.clusters.filter((c) => c.isSpike).length})`);
  console.log(`Flagged for human review: ${result.hits.filter((h) => h.riskScore >= 20).length}`);
  if (!dryRun) {
    console.log(`New hits saved to SQLite: ${result.persistedNewCount}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Feed scan failed:", err);
    process.exit(1);
  });
