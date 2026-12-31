import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { ArrowRight, FileStack } from "lucide-react";
import { db, schema } from "@/db";
import { getDistrictLabel } from "@/lib/constants";
import { UI_STRINGS, formatBilingualDate, t } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function FactFilesPage() {
  const locale = await getServerLocale();
  const files = await db
    .select()
    .from(schema.factFiles)
    .where(eq(schema.factFiles.status, "published"))
    .orderBy(desc(schema.factFiles.lastUpdatedAt));

  const counts = await db
    .select({
      factFileId: schema.factFileItems.factFileId,
      count: sql<number>`count(*)`,
    })
    .from(schema.factFileItems)
    .groupBy(schema.factFileItems.factFileId);
  const countMap = new Map(counts.map((c) => [c.factFileId, Number(c.count)]));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 border-b border-[var(--border-subtle)] pb-4">
        <h1 className="font-display flex items-center gap-2.5 text-3xl font-bold">
          <FileStack className="brand-text h-7 w-7" aria-hidden="true" />
          {t(UI_STRINGS.home.featuredFactFiles, locale)}
        </h1>
        <p className="text-muted mt-1 text-sm sm:text-base">
          {t(UI_STRINGS.home.featuredFactFilesSub, locale)}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {files.map((ff) => (
          <article key={ff.id} className="surface-card flex flex-col overflow-hidden rounded-xl">
            <img
              src={ff.coverImageUrl || "/images/factfile-dossier.jpg"}
              alt={locale === "bn" ? ff.titleBn : ff.titleEn}
              className="aspect-video w-full object-cover"
            />
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <div className="text-muted mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="rounded bg-[#0f4c5c] px-2 py-0.5 text-white">
                    {countMap.get(ff.id) ?? 0} {t(UI_STRINGS.entry.entriesCount, locale)}
                  </span>
                  <span>{getDistrictLabel(ff.district, locale)}</span>
                  <span>• {formatBilingualDate(ff.lastUpdatedAt, locale)}</span>
                </div>
                <h2 className="font-display text-2xl font-bold leading-snug">
                  <Link href={`/fact-files/${ff.slug}`} className="hover:text-[var(--brand-primary)] hover:underline">
                    {locale === "bn" ? ff.titleBn : ff.titleEn}
                  </Link>
                </h2>
                <p className="text-muted mt-2 text-sm leading-relaxed">
                  {locale === "bn" ? ff.subtitleBn : ff.subtitleEn}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
                <span className="text-muted truncate text-xs">
                  {locale === "bn" ? ff.lastChangelogNoteBn : ff.lastChangelogNoteEn}
                </span>
                <Link
                  href={`/fact-files/${ff.slug}`}
                  className="brand-text ml-3 inline-flex shrink-0 items-center gap-1 text-sm font-bold hover:underline"
                >
                  {locale === "bn" ? "খুলুন" : "Open"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
