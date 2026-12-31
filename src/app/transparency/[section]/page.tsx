import Link from "next/link";
import { notFound } from "next/navigation";
import { VerdictBadge } from "@/components/VerdictBadge";
import { VERDICTS, VERDICT_KEYS } from "@/lib/constants";
import { listCorrections } from "@/lib/firestore-data";
import { formatBilingualDateTime } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

const SECTIONS = ["methodology", "verdicts", "neutrality", "corrections", "privacy"] as const;

export default async function TransparencyPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!SECTIONS.includes(section as (typeof SECTIONS)[number])) notFound();
  const locale = await getServerLocale();

  const recentCorrections = section === "corrections" ? (await listCorrections()).slice(0, 30) : [];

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
          <Link key={tab.key} href={`/transparency/${tab.key}`} className={`rounded-md px-3 py-1.5 text-xs font-bold transition sm:text-sm ${section === tab.key ? "bg-[#0f4c5c] text-white" : "surface-subtle hover:border-[var(--brand-primary)]"}`}>
            {locale === "bn" ? tab.bn : tab.en}
          </Link>
        ))}
      </nav>

      {section === "methodology" && (
        <article className="space-y-5">
          <h1 className="font-display text-3xl font-bold">{locale === "bn" ? "সম্পাদকীয় যাচাই পদ্ধতি" : "Editorial Verification Methodology"}</h1>
          <div className="surface-card space-y-4 rounded-xl p-6 text-sm leading-relaxed sm:text-base">
            <p>{locale === "bn" ? "সিএইচটি রিউমার স্ক্যানার প্রতিটি দাবি ৫টি ধাপে যাচাই করে: (১) দাবি নির্বাচন ও আর্কাইভিং, (২) প্রাথমিক ও সরকারি উৎস অনুসন্ধান, (৩) ডিজিটাল ফরেনসিক, (৪) পাল্টা বক্তব্য ও জবাবের অধিকার, এবং (৫) মানব সম্পাদকের চূড়ান্ত অনুমোদন।" : "Every claim follows a five-stage human-led pipeline: archiving, primary-source verification, digital forensics, competing perspectives documentation, and human editor sign-off."}</p>
            <p>{locale === "bn" ? "কোনো এআই টুল বা স্বয়ংক্রিয় স্ক্যানার কখনোই চূড়ান্ত রায় নির্ধারণ বা স্বয়ংক্রিয় প্রকাশ করে না।" : "AI assistants and automated monitors NEVER assign final verdicts or auto-publish content."}</p>
          </div>
        </article>
      )}

      {section === "verdicts" && (
        <article className="space-y-5">
          <h1 className="font-display text-3xl font-bold">{locale === "bn" ? "মানসম্মত রায়ের সংজ্ঞা" : "Standardized Verdict Definitions"}</h1>
          <div className="grid gap-4 sm:grid-cols-2">
            {VERDICT_KEYS.map((key) => {
              const meta = VERDICTS[key];
              return (
                <div key={key} className="surface-card space-y-2 rounded-xl p-5">
                  <VerdictBadge verdict={key} locale={locale} size="sm" />
                  <p className="text-muted text-sm leading-relaxed">{locale === "bn" ? meta.descriptionBn : meta.descriptionEn}</p>
                  <p className="text-muted font-mono text-[11px]">ClaimReview Rating: {meta.schemaRatingValue}/5 ({meta.schemaAlternateName})</p>
                </div>
              );
            })}
          </div>
        </article>
      )}

      {section === "neutrality" && (
        <article className="space-y-5">
          <h1 className="font-display text-3xl font-bold">{locale === "bn" ? "নিরপেক্ষতা ও জবাবের অধিকার নীতি" : "Neutrality & Right of Reply Policy"}</h1>
          <div className="surface-card space-y-4 rounded-xl p-6 text-sm leading-relaxed sm:text-base">
            <p>{locale === "bn" ? "পার্বত্য চট্টগ্রামের বহুমাত্রিক ও সংবেদনশীল তথ্য-পরিবেশে আমরা কোনো পক্ষের একক ভাষ্য গ্রহণ করি না। পরস্পরবিরোধী ক্ষেত্রে সব পক্ষের বক্তব্য পাশাপাশি নথিভুক্ত করে DISPUTED_UNVERIFIED রেটিং প্রদান করি।" : "CHT Rumor Scanner maintains strict neutrality across state agencies, local councils, regional portals, and indigenous communities, documenting conflicting accounts under DISPUTED_UNVERIFIED."}</p>
          </div>
        </article>
      )}

      {section === "corrections" && (
        <article className="space-y-6">
          <h1 className="font-display text-3xl font-bold">{locale === "bn" ? "সংশোধনী নীতি ও উন্মুক্ত লগ" : "Correction Policy & Public Log"}</h1>
          <section className="surface-card rounded-xl p-6">
            <h2 className="font-display mb-4 text-lg font-bold">{locale === "bn" ? "সাম্প্রতিক সংশোধনীসমূহ" : "Recent Logged Corrections"}</h2>
            {recentCorrections.length === 0 ? (
              <p className="text-muted text-sm">{locale === "bn" ? "এখনো কোনো সংশোধনী নথিভুক্ত নেই।" : "No corrections logged yet."}</p>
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
          <h1 className="font-display text-3xl font-bold">{locale === "bn" ? "গোপনীয়তা ও ভিকটিম নিরাপত্তা নীতি" : "Privacy & Victim-Safety Policy"}</h1>
          <div className="surface-card space-y-4 rounded-xl p-6 text-sm leading-relaxed sm:text-base">
            <ul className="list-disc space-y-2 pl-5">
              <li>{locale === "bn" ? "তথ্যদাতা সুরক্ষা: যোগাযোগের তথ্য ঐচ্ছিক এবং আইপি অ্যাড্রেস কেবল HMAC হ্যাশ আকারে ব্যবহৃত হয়।" : "Tipster contact details are optional and IP addresses are HMAC-hashed strictly for rate limiting."}</li>
              <li>{locale === "bn" ? "ভিকটিম-নিরাপদ আর্কাইভিং: প্রকাশের আগে মুখাবয়ব, নাম ও ব্যক্তিগত তথ্য Redaction Studio দিয়ে আবৃত করা বাধ্যতামূলক।" : "Redact faces, minors, private handles, and phone numbers in Tab B before archiving or publishing."}</li>
              <li>{locale === "bn" ? "ব্রাউজার-ভিত্তিক ফরেনসিক: Tab B ও Tab C সম্পূর্ণ আপনার ডিভাইসেই চলে — সংবেদনশীল ফাইল সার্ভারে আপলোড হয় না।" : "Scanner Lab Tab B and Tab C run 100% locally in your browser without uploading sensitive media."}</li>
            </ul>
          </div>
        </article>
      )}
    </div>
  );
}
