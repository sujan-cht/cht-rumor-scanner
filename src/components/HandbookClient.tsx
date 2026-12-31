"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  Layers,
  ListChecks,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import {
  DISORDER_TYPES,
  FIRST_DRAFT_7_TYPES,
  HANDBOOK_LIBRARY,
  MANIPULATION_TACTICS,
} from "@/lib/constants";

const SIFT_CHECKLIST = [
  {
    id: "s1",
    phase: "S — Stop",
    bn: "আবেগী, ভীতিকর বা উস্কানিমূলক পোস্ট দেখে তাৎক্ষণিকভাবে শেয়ার/রিঅ্যাক্ট করা থেকে থামলাম।",
    en: "Paused before reacting to or sharing an emotional, shocking, or urgent claim.",
  },
  {
    id: "i1",
    phase: "I — Investigate Source",
    bn: "পোস্টকারী পেজ/অ্যাকাউন্টের পরিচয়, তৈরির তারিখ ও ডোমেইন নাম (RDAP বয়স) যাচাই করলাম।",
    en: "Checked who uploaded the post, account creation history, and domain age via RDAP.",
  },
  {
    id: "f1",
    phase: "F — Find Better Coverage",
    bn: "অন্তত ২–৩টি স্বাধীন মূলধারার সংবাদমাধ্যম বা ফ্যাক্ট-চেকার (Rumor Scanner/Dismislab/Fact-Watch) খুঁজলাম।",
    en: "Searched 2–3 independent newsrooms or fact-checkers (Rumor Scanner/Dismislab/Fact-Watch).",
  },
  {
    id: "t1",
    phase: "T — Trace to Original",
    bn: "উদ্ধৃতি, ফটোকার্ড বা ভিডিও ক্লিপের মূল (প্রথম) উৎস ও প্রকাশের তারিখ পর্যন্ত ট্রেস করলাম।",
    en: "Traced quotes, photocards, or video clips back to the earliest original source & date.",
  },
  {
    id: "p1",
    phase: "4-Pillar: Provenance",
    bn: "ছবি/ভিডিওটি এডিট, ক্রপ বা AI-সৃষ্ট কি না (EXIF/C2PA ও ELA) পরীক্ষা করলাম।",
    en: "Checked EXIF/C2PA metadata and ELA for manipulation or generative AI artifacts.",
  },
  {
    id: "p2",
    phase: "4-Pillar: Location",
    bn: "সাইনবোর্ড, ভাষা, গাড়ির নম্বর প্লেট ও আবহাওয়া পার্বত্য চট্টগ্রামের সাথে মিলিয়ে দেখলাম।",
    en: "Verified signage scripts, license plates, landmarks, and foliage against CHT location.",
  },
  {
    id: "p3",
    phase: "Right of Reply",
    bn: "বিতর্কিত ক্ষেত্রে উভয় পক্ষের (সরকারি/স্থানীয়/আদিবাসী সূত্র) বক্তব্য নথিভুক্ত করলাম।",
    en: "Documented competing perspectives from official, local council, and community sources.",
  },
  {
    id: "p4",
    phase: "Victim Safety",
    bn: "আর্কাইভ বা প্রকাশের আগে ভিকটিমের মুখ, ফোন নম্বর ও ব্যক্তিগত তথ্য ব্লার/আবৃত করলাম।",
    en: "Redacted victims' faces, minors, private handles, and phone numbers before archiving.",
  },
];

const CHECKLIST_KEY = "cht-sift-checklist";
const checklistListeners = new Set<() => void>();

function subscribeChecklist(cb: () => void) {
  checklistListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CHECKLIST_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    checklistListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getChecklistSnapshot(): string {
  try {
    return localStorage.getItem(CHECKLIST_KEY) || "{}";
  } catch {
    return "{}";
  }
}

export function HandbookClient() {
  const { locale } = useLanguage();
  const checkedJson = useSyncExternalStore(
    subscribeChecklist,
    getChecklistSnapshot,
    () => "{}"
  );
  let checked: Record<string, boolean> = {};
  try {
    checked = JSON.parse(checkedJson) as Record<string, boolean>;
  } catch {
    checked = {};
  }

  const [caseNote, setCaseNote] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Truth Sandwich Builder State
  const [tsFactFirst, setTsFactFirst] = useState("");
  const [tsMyth, setTsMyth] = useState("");
  const [tsTactic, setTsTactic] = useState<string>(MANIPULATION_TACTICS[0].key);
  const [tsFactEnd, setTsFactEnd] = useState("");
  const [tsSource, setTsSource] = useState("");

  const toggleItem = (id: string) => {
    const next = { ...checked, [id]: !checked[id] };
    try {
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    checklistListeners.forEach((cb) => cb());
  };

  const completedCount = SIFT_CHECKLIST.filter((c) => checked[c.id]).length;
  const pct = Math.round((completedCount / SIFT_CHECKLIST.length) * 100);

  const selectedTactic = MANIPULATION_TACTICS.find((t) => t.key === tsTactic) ?? MANIPULATION_TACTICS[0];

  const sandwichOutput =
    locale === "bn"
      ? [
          `✅ সত্য তথ্য: ${tsFactFirst || "[এখানে যাচাইকৃত মূল সত্যটি প্রথমে লিখুন]"}`,
          `⚠️ যেভাবে বিভ্রান্তি ছড়ানো হয়েছে: ${tsMyth || "[গুজবটি সংক্ষেপে ও নিরপেক্ষভাবে একবার উল্লেখ করুন]"}`,
          `🧠 ব্যবহৃত কৌশল (${selectedTactic.labelBn}): ${selectedTactic.prebunkBn}`,
          `🔎 প্রকৃত প্রমাণ ও উৎস: ${tsFactEnd || "[প্রাথমিক উৎস কী নিশ্চিত করেছে]"} ${tsSource ? `(${tsSource})` : ""}`,
        ].join("\n\n")
      : [
          `✅ FACT FIRST: ${tsFactFirst || "[State the verified core truth first]"}`,
          `⚠️ THE MYTH (mentioned once): ${tsMyth || "[Briefly reference the false claim without amplifying hate]"}`,
          `🧠 TACTIC EXPOSED (${selectedTactic.labelEn}): ${selectedTactic.prebunkEn}`,
          `🔎 VERIFIED EVIDENCE: ${tsFactEnd || "[Reinforce the fact with primary evidence]"} ${tsSource ? `(${tsSource})` : ""}`,
        ].join("\n\n");

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const exportChecklistMarkdown = () => {
    const lines = [
      `# CHT Rumor Scanner — Verification Checklist`,
      caseNote ? `Case: ${caseNote}` : "",
      `Progress: ${completedCount}/${SIFT_CHECKLIST.length} (${pct}%)`,
      "",
      ...SIFT_CHECKLIST.map(
        (c) => `- [${checked[c.id] ? "x" : " "}] **${c.phase}**: ${locale === "bn" ? c.bn : c.en}`
      ),
    ].filter(Boolean);
    copyText(lines.join("\n"), "checklist");
  };

  return (
    <div className="space-y-8">
      {/* 1. Interactive SIFT + 4-Pillar Verification Checklist */}
      <section className="app-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display flex items-center gap-2 text-xl font-bold">
              <ListChecks className="brand-text h-5 w-5" aria-hidden="true" />
              {locale === "bn"
                ? "ইন্টারঅ্যাক্টিভ SIFT ও ৪-স্তম্ভ যাচাই চেকলিস্ট"
                : "Interactive SIFT + 4-Pillar Field Checklist"}
            </h2>
            <p className="text-muted mt-1 text-xs sm:text-sm">
              {locale === "bn"
                ? "Verification Handbook, IberCHECK ও SIFT পদ্ধতি অনুসারে প্রতিটি ধাপ টিক দিন (ব্রাউজারে স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়)।"
                : "Synthesized from Verification Handbook, IberCHECK (2026), and SIFT. Progress saves locally on your device."}
            </p>
          </div>
          <span className="rounded-full bg-[#0f4c5c] px-3 py-1 font-mono text-xs font-bold text-white">
            {completedCount}/{SIFT_CHECKLIST.length} ({pct}%)
          </span>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
        </div>

        <input
          type="text"
          value={caseNote}
          onChange={(e) => setCaseNote(e.target.value)}
          placeholder={locale === "bn" ? "কেস নোট / দাবির শিরোনাম (ঐচ্ছিক)" : "Case note / claim title (optional)"}
          className="mt-4 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-sm"
        />

        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {SIFT_CHECKLIST.map((item) => (
            <li key={item.id}>
              <label className="surface-subtle flex cursor-pointer items-start gap-2.5 rounded-xl p-3 text-xs sm:text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(checked[item.id])}
                  onChange={() => toggleItem(item.id)}
                  className="mt-1 h-4 w-4 shrink-0"
                />
                <span>
                  <strong className="brand-text block text-[11px] uppercase tracking-wide">{item.phase}</strong>
                  <span className={checked[item.id] ? "line-through opacity-70" : ""}>
                    {locale === "bn" ? item.bn : item.en}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportChecklistMarkdown}
            className="brand-bg inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
          >
            <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
            {copiedKey === "checklist"
              ? locale === "bn" ? "কপি হয়েছে!" : "Copied Markdown!"
              : locale === "bn" ? "চেকলিস্ট রিপোর্ট কপি করুন" : "Copy Verification Log"}
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.removeItem(CHECKLIST_KEY);
              } catch {
                // ignore
              }
              checklistListeners.forEach((cb) => cb());
            }}
            className="surface-subtle inline-flex min-h-10 items-center rounded-xl px-4 py-2 text-xs font-bold"
          >
            {locale === "bn" ? "রিসেট করুন" : "Reset"}
          </button>
        </div>
      </section>

      {/* 2. Information Disorder Matrix (Mis / Dis / Mal / Hate / Propaganda) */}
      <section className="space-y-4">
        <h2 className="font-display flex items-center gap-2 text-xl font-bold sm:text-2xl">
          <Layers className="brand-text h-5 w-5" aria-hidden="true" />
          {locale === "bn"
            ? "মিস, ডিস, ম্যালইনফরমেশন ও প্রোপাগান্ডা পার্থক্য (First Draft ও MRDI)"
            : "Information Disorder Matrix (First Draft & MRDI)"}
        </h2>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {DISORDER_TYPES.map((d) => (
            <div key={d.key} className="app-card space-y-2 rounded-2xl p-4">
              <span className={`inline-flex rounded-lg border px-2.5 py-0.5 text-xs font-bold ${d.badgeClass}`}>
                {locale === "bn" ? d.labelBn : d.labelEn}
              </span>
              <p className="text-muted text-xs leading-relaxed sm:text-sm">
                {locale === "bn" ? d.descBn : d.descEn}
              </p>
            </div>
          ))}
        </div>

        <div className="app-card rounded-2xl p-5">
          <h3 className="font-display mb-3 text-base font-bold">
            {locale === "bn"
              ? "First Draft: মিস ও ডিসইনফরমেশনের ৭টি ধরন"
              : "First Draft: 7 Types of Mis- and Disinformation"}
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {FIRST_DRAFT_7_TYPES.map((tItem) => (
              <div key={tItem.key} className="surface-subtle rounded-xl p-3 text-xs sm:text-sm">
                <p className="font-bold">{locale === "bn" ? tItem.labelBn : tItem.labelEn}</p>
                <p className="text-muted mt-1 text-xs">{locale === "bn" ? tItem.descBn : tItem.descEn}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Truth Sandwich Builder (Debunking Handbook 2020) */}
      <section className="app-card rounded-2xl p-5 sm:p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-bold">
          <ShieldCheck className="brand-text h-5 w-5" aria-hidden="true" />
          {locale === "bn"
            ? "Truth Sandwich খণ্ডন পোস্ট বিল্ডার (গুজব শক্তিশালী না করেই জবাব)"
            : "Truth Sandwich Debunk Builder (Debunking Handbook 2020)"}
        </h2>
        <p className="text-muted mt-1 text-xs sm:text-sm">
          {locale === "bn"
            ? "মিথ্যা কথা বারবার বললে সেটি মানুষের মনে সত্য হিসেবে বসে যেতে পারে (Illusory Truth Effect)। তাই প্রথমে সত্য → একবার মিথ ও কৌশল শনাক্ত → শেষে আবার প্রমাণসহ সত্য লিখুন।"
            : "Repeating myths reinforces familiarity (Illusory Truth Effect). Use Fact → Myth once + Tactic exposed → Fact again."}
        </p>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold">{locale === "bn" ? "১. প্রথমে মূল সত্য (Fact First)" : "1. Lead with Fact First"}</label>
              <textarea rows={2} value={tsFactFirst} onChange={(e) => setTsFactFirst(e.target.value)} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block font-bold">{locale === "bn" ? "২. গুজবটি সংক্ষেপে (একবার)" : "2. Reference Myth Briefly (Once)"}</label>
              <textarea rows={2} value={tsMyth} onChange={(e) => setTsMyth(e.target.value)} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block font-bold">{locale === "bn" ? "৩. ব্যবহৃত ম্যানিপুলেশন কৌশল" : "3. Manipulation Tactic Used"}</label>
              <select value={tsTactic} onChange={(e) => setTsTactic(e.target.value)} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm">
                {MANIPULATION_TACTICS.map((tk) => (
                  <option key={tk.key} value={tk.key}>{locale === "bn" ? tk.labelBn : tk.labelEn}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold">{locale === "bn" ? "৪. শেষে আবার প্রমাণ ও মূল উৎস" : "4. Reinforce Fact & Primary Source"}</label>
              <textarea rows={2} value={tsFactEnd} onChange={(e) => setTsFactEnd(e.target.value)} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
              <input type="text" value={tsSource} onChange={(e) => setTsSource(e.target.value)} placeholder={locale === "bn" ? "উৎস URL বা নথি" : "Source URL or document"} className="mt-2 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-3 rounded-2xl bg-[var(--bg-subtle)] p-4">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
                {locale === "bn" ? "প্রস্তুতকৃত পোস্ট / স্ক্রিপ্ট" : "Ready-to-Post Debunk Output"}
              </p>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{sandwichOutput}</pre>
            </div>
            <button
              type="button"
              onClick={() => copyText(sandwichOutput, "sandwich")}
              className="brand-bg inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
            >
              <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
              {copiedKey === "sandwich"
                ? locale === "bn" ? "কপি হয়েছে!" : "Copied!"
                : locale === "bn" ? "Truth Sandwich কপি করুন" : "Copy Truth Sandwich"}
            </button>
          </div>
        </div>
      </section>

      {/* 4. Prebunking / Inoculation Quick Cards */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold sm:text-2xl">
          {locale === "bn"
            ? "প্রিবাংকিং / ইনোকুলেশন কার্ড (গুজব ছড়ানোর আগেই প্রতিরোধ)"
            : "Prebunking / Inoculation Cards"}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MANIPULATION_TACTICS.map((tk) => (
            <div key={tk.key} className="app-card rounded-2xl p-4 text-xs sm:text-sm">
              <p className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                <span>{locale === "bn" ? tk.labelBn : tk.labelEn}</span>
              </p>
              <p className="text-muted mt-1.5 text-xs leading-relaxed">
                {locale === "bn" ? tk.prebunkBn : tk.prebunkEn}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Referenced Fact-Checking Handbooks Library */}
      <section className="space-y-4">
        <h2 className="font-display flex items-center gap-2 text-xl font-bold sm:text-2xl">
          <BookOpen className="brand-text h-5 w-5" aria-hidden="true" />
          {locale === "bn"
            ? "তথ্যসূত্র ও ফ্যাক্ট-চেকিং হ্যান্ডবুক লাইব্রেরি"
            : "Fact-Checking Handbooks & Reference Library"}
        </h2>
        <div className="grid gap-3.5 sm:grid-cols-2">
          {HANDBOOK_LIBRARY.map((hb) => (
            <a
              key={hb.id}
              href={hb.url}
              target="_blank"
              rel="noopener noreferrer"
              className="app-card group flex flex-col justify-between rounded-2xl p-4 transition hover:border-[var(--brand-primary)]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-base font-bold group-hover:text-[var(--brand-primary)]">
                    {locale === "bn" ? hb.titleBn : hb.titleEn}
                  </h3>
                  <ExternalLink className="text-muted h-4 w-4 shrink-0" aria-hidden="true" />
                </div>
                <p className="brand-text mt-0.5 text-[11px] font-bold">{hb.author}</p>
                <p className="text-muted mt-2 text-xs leading-relaxed">
                  {locale === "bn" ? hb.summaryBn : hb.summaryEn}
                </p>
              </div>
            </a>
          ))}
        </div>
        <div className="pt-2">
          <Link
            href="/scanner?tab=analyze"
            className="brand-bg inline-flex min-h-11 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
          >
            <span>{locale === "bn" ? "স্ক্যানার ল্যাবে অনুশীলন করুন" : "Practice inside Scanner Lab"}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
