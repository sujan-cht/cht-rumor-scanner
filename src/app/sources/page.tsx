import { SourcesClient } from "@/components/SourcesClient";
import { listFactChecks } from "@/lib/firestore-data";
import {
  computeChtInsights,
  normalizeRecordsToEditorial,
} from "@/services/factCheckService";

export const dynamic = "force-dynamic";

export default async function SourcesPage() {
  const records = await listFactChecks({ includeDrafts: false });
  const items = normalizeRecordsToEditorial(records);
  const insights = computeChtInsights(items);

  return (
    <SourcesClient
      totalCount={items.length}
      byDistrict={insights.byDistrict}
      byTactic={insights.byTactic}
      bySource={insights.bySource}
    />
  );
}
