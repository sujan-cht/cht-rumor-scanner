import Link from "next/link";
import { notFound } from "next/navigation";
import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { VerdictBadge } from "@/components/VerdictBadge";
import { VERDICTS, VERDICT_KEYS } from "@/lib/constants";
import { formatBilingualDateTime } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

const SECTIONS = [
  "methodology",
  "verdicts",
  "neutrality",
  "corrections",
  "privacy",
] as const;

export default async function TransparencyPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!SECTIONS.includes(section as (typeof SECTIONS)[number])) {
    notFound();
  }
  const locale = await getServerLocale();

  const recentCorrections =
    section === "corrections"
      ? await db
          .select()
          .from(schema.corrections)
          .orderBy(desc(schema.corrections.createdAt))
          .limit(30)
      : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <nav aria-label="Transparency sections" className="mb-8 flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-4">
        {[
          { key: "methodology", bn: "যাচাই পদ্ধতি", en: "Methodology" },
          { key: "verdicts", bn: "রায়ের সংজ্ঞা", en: "Verdict Definitions" },
          { key: "neutrality", bn: "নিরপেক্ষতা নীতি", en: "Neutrality Policy" },
          { key: "corrections", bn: "সংশোধনী নীতি ও লগ", en: "Correction Policy" },
          { key: "privacy", bn: "গোপনীয়তা ও ভিকটিম নিরাপত্তা", en: "Privacy & Victim Safety" },
        ].map((tab) => (
          <Link
            key={tab.key}
            href={`/transparency/${tab.key}`}
            className={`rounded-md px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
              section === tab.key
                ? "bg-[#0f4c5c] text-white"
                : "surface-subtle hover:border-[var(--brand-primary)]"
            }`}
          >
            {locale === "bn" ? tab.bn : tab.en}
          </Link>
        ))}
      </nav>

      {section === "methodology" && (
        <article className="space-y-5">
          <h1 className="font-display text-3xl font-bold">
            {locale === "bn" ? "সম্পাদকীয় যাচাই পদ্ধতি" : "Editorial Verification Methodology"}
          </h1>
          <div className="surface-card space-y-4 rounded-xl p-6 text-sm leading-relaxed sm:text-base">
            <p>
              {locale === "bn"
                ? "সিএইচটি রিউমার স্ক্যানার প্রতিটি দাবি ৫টি ধাপে যাচাই করে: (১) দাবি নির্বাচন ও আর্কাইভিং, (২) প্রাথমিক ও সরকারি উৎস অনুসন্ধান, (৩) ডিজিটাল ফরেনসিক (EXIF/C2PA, ELA, dHash, কিফ্রেম ও RDAP), (৪) পরস্পরবিরোধী ক্ষেত্রে সংশ্লিষ্ট পক্ষগুলোর বক্তব্য ও জবাবের অধিকার সংরক্ষণ, এবং (৫) মানব সম্পাদকের দ্বিতীয় পর্যালোচনার পর চূড়ান্ত রায় প্রকাশ।"
                : "Every claim follows a five-stage human-led pipeline: (1) Selection & permanent web archiving, (2) Primary & official source verification, (3) Technical forensics (EXIF/C2PA, ELA, perceptual dHash, video keyframes, RDAP), (4) Right of reply / competing perspectives documentation when accounts diverge, and (5) Second-editor human approval prior to publication."}
            </p>
            <p>
              {locale === "bn"
                ? "গুরুত্বপূর্ণ নীতি: কোনো কৃত্রিম বুদ্ধিমত্তা (AI) টুল, কীওয়ার্ড স্কোর বা স্বয়ংক্রিয় স্ক্যানার কখনোই চূড়ান্ত রায় নির্ধারণ বা স্বয়ংক্রিয় প্রকাশ করে না।"
                : "Strict rule: AI assistants, keyword risk scores, and automated feed monitors NEVER assign final verdicts or auto-publish content. They strictly flag leads for human editorial verification."}
            </p>
          </div>
        </article>
      )}

      {section === "verdicts" && (
        <article className="space-y-5">
          <h1 className="font-display text-3xl font-bold">
            {locale === "bn" ? "মানসম্মত রায়ের সংজ্ঞা" : "Standardized Verdict Definitions"}
          </h1>
          <div className="grid gap-4 sm:grid-cols-2">
            {VERDICT_KEYS.map((key) => {
              const meta = VERDICTS[key];
              return (
                <div key={key} className="surface-card space-y-2 rounded-xl p-5">
                  <VerdictBadge verdict={key} locale={locale} size="sm" />
                  <p className="text-muted text-sm leading-relaxed">
                    {locale === "bn" ? meta.descriptionBn : meta.descriptionEn}
                  </p>
                  <p className="text-muted font-mono text-[11px]">
                    ClaimReview Rating: {meta.schemaRatingValue}/5 ({meta.schemaAlternateName})
                  </p>
                </div>
              );
            })}
          </div>
        </article>
      )}

      {section === "neutrality" && (
        <article className="space-y-5">
          <h1 className="font-display text-3xl font-bold">
            {locale === "bn" ? "নিরপেক্ষতা ও জবাবের অধিকার নীতি" : "Neutrality & Right of Reply Policy"}
          </h1>
          <div className="surface-card space-y-4 rounded-xl p-6 text-sm leading-relaxed sm:text-base">
            <p>
              {locale === "bn"
                ? "পার্বত্য চট্টগ্রামের বহুমাত্রিক ও সংবেদনশীল তথ্য-পরিবেশে আমরা কোনো রাজনৈতিক দল, সশস্ত্র সংগঠন, সম্প্রদায় বা সরকারি সংস্থার পক্ষপাতদুষ্ট ভাষ্য গ্রহণ করি না। যাচাইকৃত প্রমাণের অভাবে কোনো দাবি মিথ্যা বা সত্য ঘোষণা করা হয় না।"
                : "Given the sensitivity of reporting across Rangamati, Khagrachhari, and Bandarban, CHT Rumor Scanner maintains strict non-partisan neutrality across state agencies, regional councils, political groups, and indigenous communities."}
            </p>
            <p>
              {locale === "bn"
                ? "যেসব ঘটনায় সরকারি বিবৃতি, স্থানীয় পরিষদ ও আঞ্চলিক গণমাধ্যমের বক্তব্য ভিন্ন হয়, সেখানে আমরা বাধ্যতামূলকভাবে 'পাল্টা বক্তব্য / জবাবের অধিকার' সেকশনে সকল পক্ষের বক্তব্য নথিভুক্ত করে 'DISPUTED_UNVERIFIED' রেটিং প্রদান করি।"
                : "Whenever official statements, local councils, and regional portals conflict without independent documentary proof, we preserve each perspective in the mandatory Competing Perspectives section and assign DISPUTED_UNVERIFIED."}
            </p>
          </div>
        </article>
      )}

      {section === "corrections" && (
        <article className="space-y-6">
          <h1 className="font-display text-3xl font-bold">
            {locale === "bn" ? "সংশোধনী নীতি ও উন্মুক্ত লগ" : "Correction Policy & Public Log"}
          </h1>
          <div className="surface-card space-y-3 rounded-xl p-6 text-sm leading-relaxed sm:text-base">
            <p>
              {locale === "bn"
                ? "প্রকাশিত কোনো প্রতিবেদনে তথ্যগত ভুল বা নতুন নির্ভরযোগ্য প্রমাণ পাওয়া গেলে আমরা গোপনে তা মুছে না ফেলে স্পষ্ট তারিখ, সময়, পূর্ববর্তী রায় ও পরিবর্তনের কারণসহ সংশ্লিষ্ট প্রতিবেদনে এবং নিচের উন্মুক্ত সংশোধনী লগে প্রকাশ করি।"
                : "Errors are never silently overwritten. When new primary evidence changes a fact or verdict, editors record a timestamped correction entry noting the previous rating, new rating, editor name, and reason directly on the article and below."}
            </p>
          </div>

          <section className="surface-card rounded-xl p-6">
            <h2 className="font-display mb-4 text-lg font-bold">
              {locale === "bn" ? "সাম্প্রতিক সংশোধনীসমূহ" : "Recent Logged Corrections"}
            </h2>
            {recentCorrections.length === 0 ? (
              <p className="text-muted text-sm">
                {locale === "bn" ? "এখনো কোনো সংশোধনী নথিভুক্ত নেই।" : "No corrections logged yet."}
              </p>
            ) : (
              <ul className="space-y-3 text-sm">
                {recentCorrections.map((c) => (
                  <li key={c.id} className="surface-subtle rounded-lg p-3.5">
                    <div className="text-muted mb-1 flex flex-wrap justify-between gap-2 text-xs font-semibold">
                      <span className="uppercase">{c.correctionType}</span>
                      <span>{formatBilingualDateTime(c.createdAt, locale)} • {c.editorName}</span>
                    </div>
                    <p>{locale === "bn" ? c.noteBn : c.noteEn}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </article>
      )}

      {section === "privacy" && (
        <article className="space-y-5">
          <h1 className="font-display text-3xl font-bold">
            {locale === "bn" ? "গোপনীয়তা ও ভিকটিম নিরাপত্তা নীতি" : "Privacy & Victim-Safety Policy"}
          </h1>
          <div className="surface-card space-y-4 rounded-xl p-6 text-sm leading-relaxed sm:text-base">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                {locale === "bn"
                  ? "তথ্যদাতা সুরক্ষা: টিপ-লাইন (/submit) ফর্মে যোগাযোগের তথ্য সম্পূর্ণ ঐচ্ছিক। আইপি অ্যাড্রেস সরাসরি সংরক্ষণ না করে কেবল HMAC হ্যাশ আকারে রেট-লিমিটিংয়ের জন্য ব্যবহৃত হয়।"
                  : "Tipster Protection: Contact fields on /submit are optional. IP addresses are HMAC-hashed strictly for rate limiting and never stored in plain text."}
              </li>
              <li>
                {locale === "bn"
                  ? "টিপ-লাইন সংযুক্তি সুরক্ষা: সাধারণ ব্যবহারকারীদের পাঠানো স্ক্রিনশট কেবল লগইনকৃত অনুমোদিত সম্পাদকরাই দেখতে পারেন এবং প্রকাশের আগে ব্যক্তিগত তথ্য ও ভিকটিমদের মুখাবয়ব অবশ্যই আবৃত (redact) করা হয়।"
                  : "Attachment Access Control: Tip-line uploads are stored outside the public webroot and served exclusively to authenticated editors. Redaction via Tab B Studio is mandatory before public archiving."}
              </li>
              <li>
                {locale === "bn"
                  ? "স্থানীয় ব্রাউজার ফরেনসিক: স্ক্যানার ল্যাবের Tab B (EXIF, ELA, Blur Studio) ও Tab C (Video Keyframe) সম্পূর্ণ ব্রাউজারের ভেতরেই চলে — সংবেদনশীল ছবি বা ভিডিও সার্ভারে পাঠানো হয় না।"
                  : "Zero-Upload Forensics: Scanner Lab Tab B (EXIF, ELA, Blur Studio) and Tab C (Keyframe Extractor) execute 100% locally in your browser so sensitive media never leaves your device."}
              </li>
            </ul>
          </div>
        </article>
      )}
    </div>
  );
}
