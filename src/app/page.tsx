import { HomeFeedClient } from "@/components/HomeFeedClient";
import { listFactChecks } from "@/lib/firestore-data";
import { normalizeRecordsToEditorial } from "@/services/factCheckService";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    area?: string;
    verdict?: string;
    source?: string;
    focus?: string;
  }>;
}) {
  const sp = await searchParams;
  const publishedRecords = await listFactChecks({ includeDrafts: false });
  const editorialItems = normalizeRecordsToEditorial(publishedRecords);

  return (
    <HomeFeedClient
      items={editorialItems}
      initialFilters={{
        q: sp.q || "",
        area: sp.area || "all",
        verdict: sp.verdict || "all",
        source: sp.source || "all",
      }}
      focusSearch={sp.focus === "search"}
    />
  );
}
