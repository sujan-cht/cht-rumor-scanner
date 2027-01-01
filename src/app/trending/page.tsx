import { TrendingClient } from "@/components/TrendingClient";
import { listFactChecks } from "@/lib/firestore-data";
import { normalizeRecordsToEditorial } from "@/services/factCheckService";

export const dynamic = "force-dynamic";

export default async function TrendingPage() {
  const records = await listFactChecks({ includeDrafts: false });
  const items = normalizeRecordsToEditorial(records);
  return <TrendingClient items={items} />;
}
