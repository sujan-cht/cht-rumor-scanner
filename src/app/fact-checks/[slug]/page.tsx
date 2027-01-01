import { notFound } from "next/navigation";
import { EditorialReaderClient } from "@/components/EditorialReaderClient";
import { generateClaimReviewJsonLd } from "@/lib/claim-review";
import { toEditorialFactCheck } from "@/lib/editorial-data";
import {
  getFactCheckByIdOrSlug,
  listCorrections,
  listEvidenceItems,
  listFactChecks,
} from "@/lib/firestore-data";
import { getServerLocale } from "@/lib/i18n-server";
import { safeJsonForScriptTag } from "@/lib/sanitize";
import { normalizeRecordsToEditorial } from "@/services/factCheckService";

export const dynamic = "force-dynamic";

interface SpreaderEntry {
  name: string;
  platform?: string;
  url?: string;
  archiveUrl?: string;
}

export default async function FactCheckDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getServerLocale();

  const fc = await getFactCheckByIdOrSlug(slug);
  if (!fc || fc.status !== "published") notFound();

  const [evidence, correctionLogs, allPublished] = await Promise.all([
    listEvidenceItems(fc.id),
    listCorrections(fc.id),
    listFactChecks({ includeDrafts: false }),
  ]);

  let spreadSocial: SpreaderEntry[] = [];
  let spreadMedia: SpreaderEntry[] = [];
  try {
    spreadSocial = JSON.parse(fc.spreadSocialJson || "[]");
    spreadMedia = JSON.parse(fc.spreadMediaJson || "[]");
  } catch {
    spreadSocial = [];
    spreadMedia = [];
  }

  const editorialItem = toEditorialFactCheck(fc, 0);
  const related = normalizeRecordsToEditorial(
    allPublished.filter((x) => x.id !== fc.id)
  )
    .sort((a, b) => {
      const sameDistA = a.district === fc.district ? 2 : 0;
      const sameDistB = b.district === fc.district ? 2 : 0;
      const sameVerbA = a.verdictGroup === editorialItem.verdictGroup ? 1 : 0;
      const sameVerbB = b.verdictGroup === editorialItem.verdictGroup ? 1 : 0;
      return sameDistB + sameVerbB - (sameDistA + sameVerbA);
    })
    .slice(0, 4);

  const claimReview = generateClaimReviewJsonLd({
    slug: fc.slug,
    titleBn: fc.titleBn,
    titleEn: fc.titleEn,
    claimedTextBn: fc.claimedTextBn,
    claimedTextEn: fc.claimedTextEn,
    verdict: fc.verdict,
    claimDate: fc.claimDate,
    firstPublishedAt: fc.firstPublishedAt,
    lastUpdatedAt: fc.lastUpdatedAt,
    authorName: fc.authorName,
    spreadSources: [
      ...spreadSocial.map((s) => s.name),
      ...spreadMedia.map((m) => m.name),
    ].filter(Boolean),
    locale,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonForScriptTag(claimReview) }}
      />
      <EditorialReaderClient
        item={editorialItem}
        spreadSocial={spreadSocial}
        spreadMedia={spreadMedia}
        evidence={evidence.map((ev) => ({
          id: ev.id,
          labelBn: ev.labelBn,
          labelEn: ev.labelEn,
          filePath: ev.filePath,
          sha256: ev.sha256,
          phash: ev.phash,
          capturedAt: ev.capturedAt,
          isRedacted: ev.isRedacted,
        }))}
        correctionLogs={correctionLogs.map((c) => ({
          id: c.id,
          correctionType: c.correctionType,
          noteBn: c.noteBn,
          noteEn: c.noteEn,
          editorName: c.editorName,
          createdAt: c.createdAt,
        }))}
        related={related}
      />
    </>
  );
}
