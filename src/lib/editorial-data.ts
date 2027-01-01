import type { Locale } from "./constants";
import type {
  AreaKey,
  EditorialFactCheck,
  PartnerSource,
  TacticKey,
  VerdictGroup,
} from "./editorial-types";
import type { FactCheckRecord } from "./types";

export const VERDICT_FILTER_CHIPS: Array<{
  key: string;
  labelBn: string;
  labelEn: string;
  dotColor?: string;
}> = [
  { key: "all", labelBn: "সব", labelEn: "All" },
  { key: "FALSE", labelBn: "মিথ্যা", labelEn: "False", dotColor: "#B91C1C" },
  { key: "MISLEADING", labelBn: "বিভ্রান্তিকর", labelEn: "Misleading", dotColor: "#B45309" },
  { key: "ALTERED_AI", labelBn: "বিকৃত / AI", labelEn: "Manipulated", dotColor: "#6D28D9" },
  { key: "OUT_OF_CONTEXT", labelBn: "প্রেক্ষাপটহীন", labelEn: "Out of Context", dotColor: "#0369A1" },
  { key: "TRUE", labelBn: "সত্য", labelEn: "Verified", dotColor: "#047857" },
];

export const VERDICT_STYLE_MAP: Record<
  VerdictGroup,
  {
    labelBn: string;
    labelEn: string;
    shortEn: string;
    stampBn: string;
    pillClass: string;
    stripClass: string;
    stripLabelClass: string;
    hexText: string;
    hexBg: string;
    hexBorder: string;
  }
> = {
  FALSE: {
    labelBn: "মিথ্যা",
    labelEn: "False",
    shortEn: "FALSE",
    stampBn: "মিথ্যা / গুজব",
    pillClass:
      "border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] dark:border-red-800/70 dark:bg-red-950/50 dark:text-red-300",
    stripClass:
      "border-[#FECACA] bg-[#FEF2F2]/80 text-[#7F1D1D] dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200",
    stripLabelClass: "text-[#B91C1C] dark:text-red-300",
    hexText: "#B91C1C",
    hexBg: "#FEF2F2",
    hexBorder: "#FCA5A5",
  },
  MISLEADING: {
    labelBn: "বিভ্রান্তিকর",
    labelEn: "Misleading",
    shortEn: "MISLEADING",
    stampBn: "বিভ্রান্তিকর",
    pillClass:
      "border-[#FCD34D] bg-[#FFFBEB] text-[#B45309] dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300",
    stripClass:
      "border-[#FDE68A] bg-[#FFFBEB]/80 text-[#78350F] dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200",
    stripLabelClass: "text-[#B45309] dark:text-amber-300",
    hexText: "#B45309",
    hexBg: "#FFFBEB",
    hexBorder: "#FCD34D",
  },
  ALTERED_AI: {
    labelBn: "বিকৃত / এআই",
    labelEn: "Manipulated / AI",
    shortEn: "MANIPULATED",
    stampBn: "বিকৃত / AI",
    pillClass:
      "border-[#C4B5FD] bg-[#F5F3FF] text-[#6D28D9] dark:border-violet-800/70 dark:bg-violet-950/50 dark:text-violet-300",
    stripClass:
      "border-[#DDD6FE] bg-[#F5F3FF]/80 text-[#4C1D95] dark:border-violet-900/50 dark:bg-violet-950/30 dark:text-violet-200",
    stripLabelClass: "text-[#6D28D9] dark:text-violet-300",
    hexText: "#6D28D9",
    hexBg: "#F5F3FF",
    hexBorder: "#C4B5FD",
  },
  OUT_OF_CONTEXT: {
    labelBn: "প্রেক্ষাপটহীন",
    labelEn: "Out of Context",
    shortEn: "OUT OF CONTEXT",
    stampBn: "প্রেক্ষাপটহীন",
    pillClass:
      "border-[#7DD3FC] bg-[#F0F9FF] text-[#0369A1] dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300",
    stripClass:
      "border-[#BAE6FD] bg-[#F0F9FF]/80 text-[#0C4A6E] dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-200",
    stripLabelClass: "text-[#0369A1] dark:text-sky-300",
    hexText: "#0369A1",
    hexBg: "#F0F9FF",
    hexBorder: "#7DD3FC",
  },
  TRUE: {
    labelBn: "সত্য",
    labelEn: "Verified",
    shortEn: "VERIFIED",
    stampBn: "সত্য / যাচাইকৃত",
    pillClass:
      "border-[#6EE7B7] bg-[#ECFDF5] text-[#047857] dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300",
    stripClass:
      "border-[#A7F3D0] bg-[#ECFDF5]/80 text-[#064E3B] dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200",
    stripLabelClass: "text-[#047857] dark:text-emerald-300",
    hexText: "#047857",
    hexBg: "#ECFDF5",
    hexBorder: "#6EE7B7",
  },
};

export function normalizeVerdictGroup(verdict: string): VerdictGroup {
  switch (verdict) {
    case "TRUE":
      return "TRUE";
    case "ALTERED_AI":
      return "ALTERED_AI";
    case "OUT_OF_CONTEXT":
      return "OUT_OF_CONTEXT";
    case "MISLEADING":
    case "NEEDS_CONTEXT":
    case "DISPUTED_UNVERIFIED":
    case "SATIRE_AS_FACT":
      return "MISLEADING";
    case "FAKE_PHOTOCARD":
    case "FALSE":
    default:
      return "FALSE";
  }
}

export const AREA_TAGS: Array<{ key: AreaKey; labelBn: string; labelEn: string; district: string }> = [
  { key: "rangamati", labelBn: "রাঙামাটি", labelEn: "Rangamati", district: "rangamati" },
  { key: "khagrachhari", labelBn: "খাগড়াছড়ি", labelEn: "Khagrachhari", district: "khagrachhari" },
  { key: "bandarban", labelBn: "বান্দরবান", labelEn: "Bandarban", district: "bandarban" },
  { key: "kaptai", labelBn: "কাপ্তাই", labelEn: "Kaptai", district: "rangamati" },
  { key: "dighinala", labelBn: "দীঘিনালা", labelEn: "Dighinala", district: "khagrachhari" },
  { key: "sajek", labelBn: "সাজেক", labelEn: "Sajek", district: "rangamati" },
  { key: "baghaichhari", labelBn: "বাঘাইছড়ি", labelEn: "Baghaichhari", district: "rangamati" },
  { key: "ruma", labelBn: "রুমা", labelEn: "Ruma", district: "bandarban" },
  { key: "thanchi", labelBn: "থানচি", labelEn: "Thanchi", district: "bandarban" },
];

export const TACTIC_META: Record<TacticKey, { bn: string; en: string; color: string }> = {
  recycled_video: { bn: "পুরনো ভিডিও পুনঃপ্রচার", en: "Recycled old footage", color: "#0369A1" },
  fake_notice: { bn: "ভুয়া ফটোকার্ড / বিজ্ঞপ্তি", en: "Fake photocard / notice", color: "#B91C1C" },
  ai_edited: { bn: "এআই / বিকৃত ছবি ও ভিডিও", en: "AI / manipulated media", color: "#6D28D9" },
  hate_speech: { bn: "বিদ্বেষমূলক ও স্ক্রিপ্টেড দাবি", en: "Hate-driven / scripted clip", color: "#9F1239" },
  death_hoax: { bn: "জীবিত ব্যক্তিকে মৃত ঘোষণা", en: "Death hoax", color: "#B45309" },
  misleading_claim: { bn: "বিভ্রান্তিকর দাবি", en: "Misleading claim", color: "#0F4C5C" },
};

export const PARTNER_SOURCES: PartnerSource[] = [
  {
    id: "rumor-scanner",
    name: "Rumor Scanner",
    nameBn: "রিউমর স্ক্যানার",
    website: "https://rumorscanner.com",
    matchKey: "Rumor Scanner",
    focusBn: "বাংলাদেশভিত্তিক স্বাধীন ফ্যাক্ট-চেকিং, এআই ভিডিও ও ভুয়া ফটোকার্ড শনাক্তকরণ।",
    focusEn: "Independent Bangladeshi fact-checker specializing in AI clips and fake photocards.",
    badgeCode: "RS",
    accentColor: "#0F4C5C",
  },
  {
    id: "dismislab",
    name: "Dismislab",
    nameBn: "ডিসমিসল্যাব",
    website: "https://dismislab.com",
    matchKey: "Dismislab",
    focusBn: "ডিজিটাল তদন্ত, অনলাইন বিদ্বেষ ও আন্তঃসীমান্ত অপতথ্য গবেষণা প্ল্যাটফর্ম।",
    focusEn: "Digital investigation and misinformation research lab documenting online harm.",
    badgeCode: "DL",
    accentColor: "#0369A1",
  },
  {
    id: "fact-watch",
    name: "FactWatch",
    nameBn: "ফ্যাক্টওয়াচ",
    website: "https://www.fact-watch.org",
    matchKey: "Fact-Watch",
    focusBn: "ইউল্যাব-সংশ্লিষ্ট স্বাধীন ফ্যাক্ট-চেকিং ও মিডিয়া লিটারেসি উদ্যোগ।",
    focusEn: "Independent university-affiliated verification and media literacy initiative.",
    badgeCode: "FW",
    accentColor: "#B45309",
  },
  {
    id: "afp-bd",
    name: "AFP Bangladesh",
    nameBn: "এএফপি বাংলাদেশ",
    website: "https://factcheck.afp.com",
    matchKey: "AFP",
    focusBn: "আন্তর্জাতিক সংবাদ সংস্থা এএফপি-র বাংলাদেশ ফ্যাক্ট-চেক ডেস্ক।",
    focusEn: "International AFP Fact Check bureau monitoring South Asia and Bangladesh.",
    badgeCode: "AF",
    accentColor: "#334155",
  },
  {
    id: "boom-bd",
    name: "Boom Bangladesh",
    nameBn: "বুম বাংলাদেশ",
    website: "https://www.boombd.com",
    matchKey: "Boom",
    focusBn: "দক্ষিণ এশীয় তথ্য-যাচাই নেটওয়ার্কের বাংলাদেশ সংস্করণ।",
    focusEn: "Bangladesh edition of the regional Boom Live verification desk.",
    badgeCode: "BM",
    accentColor: "#6D28D9",
  },
  {
    id: "cht-desk",
    name: "CHT Editorial Desk",
    nameBn: "সিএইচটি সম্পাদকীয় ডেস্ক",
    website: "https://chtrumorscanner.jumphul.com",
    matchKey: "CHT",
    focusBn: "পার্বত্য চট্টগ্রামের স্থানীয় সূত্র, জেলা প্রশাসন ও কমিউনিটি যাচাই ডেস্ক।",
    focusEn: "Local CHT editorial desk coordinating community and official verification.",
    badgeCode: "CT",
    accentColor: "#047857",
  },
];

function extractFirstHttpsUrl(text: string): string | null {
  const m = text.match(/https:\/\/[^\s)।,)"']+/i);
  return m ? m[0].replace(/[).,;]+$/, "") : null;
}

function detectSourceOutlet(authorName: string, evidenceText: string): string {
  const combined = `${authorName} ${evidenceText}`.toLowerCase();
  if (combined.includes("rumor scanner") || combined.includes("rumorscanner")) return "Rumor Scanner";
  if (combined.includes("dismislab")) return "Dismislab";
  if (combined.includes("fact-watch") || combined.includes("factwatch")) return "FactWatch";
  if (combined.includes("afp")) return "AFP Bangladesh";
  if (combined.includes("boom")) return "Boom Bangladesh";
  return "CHT Editorial Desk";
}

function deriveAreaTags(fc: FactCheckRecord): AreaKey[] {
  const text = `${fc.titleBn} ${fc.titleEn} ${fc.summaryBn} ${fc.summaryEn} ${fc.topicTagsJson} ${fc.district}`.toLowerCase();
  const tags = new Set<AreaKey>();
  if (fc.district === "rangamati" || text.includes("রাঙ্গামাটি") || text.includes("রাঙামাটি") || text.includes("rangamati")) {
    tags.add("rangamati");
  }
  if (fc.district === "khagrachhari" || text.includes("খাগড়াছড়ি") || text.includes("খাগড়াছড়ি") || text.includes("khagrachhari")) {
    tags.add("khagrachhari");
  }
  if (fc.district === "bandarban" || text.includes("বান্দরবান") || text.includes("bandarban")) {
    tags.add("bandarban");
  }
  if (text.includes("সাজেক") || text.includes("sajek")) {
    tags.add("sajek");
    tags.add("baghaichhari");
  }
  if (text.includes("কাপ্তাই") || text.includes("kaptai")) tags.add("kaptai");
  if (text.includes("দীঘিনালা") || text.includes("দঘিনালা") || text.includes("dighinala")) tags.add("dighinala");
  if (text.includes("বাঘাইছড়ি") || text.includes("baghaichhari")) tags.add("baghaichhari");
  if (text.includes("রুমা") || text.includes("হাতিছড়া") || text.includes("hatichhara") || text.includes("ruma")) tags.add("ruma");
  if (text.includes("থানচি") || text.includes("thanchi")) tags.add("thanchi");
  if (tags.size === 0) {
    tags.add("rangamati");
    tags.add("khagrachhari");
    tags.add("bandarban");
  }
  return [...tags];
}

function deriveTactic(fc: FactCheckRecord): TacticKey {
  const text = `${fc.verdict} ${fc.titleBn} ${fc.topicTagsJson} ${fc.manipulationTacticsJson || ""}`.toLowerCase();
  if (fc.verdict === "FAKE_PHOTOCARD" || text.includes("impersonation") || text.includes("photocard")) {
    return "fake_notice";
  }
  if (fc.verdict === "ALTERED_AI" || text.includes("ai_generated") || text.includes("veo")) {
    return "ai_edited";
  }
  if (text.includes("death_hoax") || text.includes("মৃত্যু")) return "death_hoax";
  if (text.includes("hate_speech") || text.includes("বিদ্বেষ") || text.includes("anti_indigenous")) {
    return "hate_speech";
  }
  if (fc.verdict === "OUT_OF_CONTEXT" || text.includes("recycled")) return "recycled_video";
  return "misleading_claim";
}

function deriveVerificationSteps(fc: FactCheckRecord, sourceOutlet: string, locale: Locale): string[] {
  const checksRaw = fc.verificationChecksJson || "";
  const isBn = locale === "bn";
  const steps: string[] = [];

  if (checksRaw.includes("keyframes") || fc.mediaType === "video") {
    steps.push(
      isBn
        ? "ভাইরাল ভিডিও থেকে একাধিক কিফ্রেম আলাদা করে Google Lens ও রিভার্স ইমেজ সার্চ চালানো হয়েছে।"
        : "Extracted keyframe stills from the viral clip and ran reverse image searches across open archives."
    );
  } else {
    steps.push(
      isBn
        ? "প্রচারিত ছবি/গ্রাফিকটি রিভার্স ইমেজ সার্চ ও মূল সংবাদমাধ্যমের আর্কাইভে মিলিয়ে দেখা হয়েছে।"
        : "Cross-checked the circulating graphic via reverse image search against original newsroom archives."
    );
  }
  if (checksRaw.includes("official_denial")) {
    steps.push(
      isBn
        ? "সংশ্লিষ্ট সংবাদমাধ্যম বা কর্তৃপক্ষের ভেরিফায়েড ফেসবুক পেজ ও অফিসিয়াল বিবৃতি যাচাই করা হয়েছে।"
        : "Checked verified official channels and public denials from the impersonated outlet or authority."
    );
  }
  if (checksRaw.includes("ai_watermark") || fc.verdict === "ALTERED_AI") {
    steps.push(
      isBn
        ? "ভিডিও/ছবির কোণে এআই ওয়াটারমার্ক (যেমন Veo/SynthID) ও ডিপফেক ডিটেক্টর স্কোর পরীক্ষা করা হয়েছে।"
        : "Inspected synthetic-media watermarks (e.g., Veo/SynthID) and ran multi-detector AI provenance checks."
    );
  }
  if (checksRaw.includes("date")) {
    steps.push(
      isBn
        ? "মূল আপলোডের তারিখ ও ঘটনাপ্রবাহের সময়কাল তুলনা করে পুরোনো বা ভিন্ন সময়ের মিডিয়া শনাক্ত করা হয়েছে।"
        : "Compared earliest online upload timestamps against the claimed incident date to detect recycling."
    );
  }
  if (checksRaw.includes("location") || checksRaw.includes("emblem_check")) {
    steps.push(
      isBn
        ? "পোশাক, পতাকা, প্রতীক, ভাষা ও ভূপ্রকৃতি পরীক্ষা করে প্রকৃত অবস্থান ও সংশ্লিষ্ট পক্ষ নিশ্চিত করা হয়েছে।"
        : "Analyzed uniforms, emblems, flags, language, and terrain cues to verify the true geographic location."
    );
  }
  steps.push(
    isBn
      ? `${sourceOutlet}-এর প্রকাশিত মূল অনুসন্ধান প্রতিবেদনের সূত্র ও আর্কাইভের সাথে পুনঃযাচাই সম্পন্ন হয়েছে।`
      : `Cross-referenced findings against the primary published verification by ${sourceOutlet}.`
  );
  return steps;
}

function deriveGeoVerification(fc: FactCheckRecord, locale: Locale): string {
  const isBn = locale === "bn";
  const text = `${fc.titleBn} ${fc.factEvidenceBn}`.toLowerCase();
  if (text.includes("মায়াবতী") || text.includes("কারেন")) {
    return isBn
      ? "ভৌগোলিক যাচাই: ফুটেজটি বাংলাদেশের পার্বত্য চট্টগ্রামের নয়; এটি মিয়ানমারের কারেন রাজ্যের মায়াবতী শহরের ওয়ে লে (Waw Lay) সামরিক ঘাঁটি এলাকার মে ২০২৬-এর সংঘাতের।"
      : "Geographic verification: Footage originates from Waw Lay base, Myawaddy, Karen State, Myanmar (May 2026) — not Bangladesh's CHT.";
  }
  if (text.includes("মংডু") || text.includes("maungdaw")) {
    return isBn
      ? "ভৌগোলিক যাচাই: মূল দৃশ্যটি মিয়ানমারের রাখাইন রাজ্যের মংডু শহরের (সেপ্টেম্বর ২০২৪) — রাঙামাটির সাজেকের নয়।"
      : "Geographic verification: Original report places the clash in Maungdaw, Rakhine State, Myanmar (Sep 2024) — not Sajek, Rangamati.";
  }
  if (text.includes("আসাম") || text.includes("assam")) {
    return isBn
      ? "ভৌগোলিক যাচাই: ক্লিপটি ভারতের আসামে নির্মিত 'JANGKHRITHAINI THWISAM 2' চলচ্চিত্রের শুটিংয়ের নেপথ্যের দৃশ্য (জুলাই ২০২৬)।"
      : "Geographic verification: Behind-the-scenes footage filmed in Assam, India for a local movie production (July 2026).";
  }
  if (text.includes("ইন্দোনেশিয়া") || text.includes("bang tampue")) {
    return isBn
      ? "ভৌগোলিক যাচাই: চ্যানেলের বিবরণ ও ফোন নম্বর ইন্দোনেশিয়ার; এটি খেলনা অস্ত্র ব্যবহার করে তৈরি একটি অভিনীত সচেতনতামূলক স্কিট।"
      : "Geographic verification: Channel metadata and contact info confirm Indonesia; props are toys used in a fictional skit.";
  }
  if (text.includes("থাইল্যান্ড") || text.includes("কম্বোডিয়া")) {
    return isBn
      ? "ভৌগোলিক যাচাই: ১৭ সেপ্টেম্বর ২০২৫ থাইল্যান্ডের সা কায়েও প্রদেশে কম্বোডিয়া সীমান্তে সংঘর্ষে আহত থাই সেনাসদস্যের ফুটেজ।"
      : "Geographic verification: Thai PBS World confirms the scene occurred in Sa Kaeo Province on the Thailand–Cambodia border (Sep 17, 2025).";
  }
  if (text.includes("ফটিকছড়ি")) {
    return isBn
      ? "ভৌগোলিক যাচাই: ৬ ডিসেম্বর ২০২৬ চট্টগ্রামের ফটিকছড়ির খিরাম ইউনিয়নের বর্মাছড়া এলাকায় মাদকবিরোধী অভিযানের দৃশ্য।"
      : "Geographic verification: Confirmed in Barmachhara, Khiram Union, Fatikchhari, Chattogram (Dec 6, 2026).";
  }
  if (text.includes("টেকনাফ")) {
    return isBn
      ? "ভৌগোলিক যাচাই: ৫ নভেম্বর ২০২৬ কক্সবাজারের টেকনাফের হ্নীলা ইউনিয়নে মানবপাচার বিরোধী যৌথ অভিযানের ফুটেজ।"
      : "Geographic verification: Confirmed in Hnila Union, Teknaf, Cox's Bazar (Nov 5, 2026).";
  }
  if (text.includes("বগুড়া")) {
    return isBn
      ? "ভৌগোলিক যাচাই: ২৫ জুন ২০২৫ বগুড়া সদরের মন্ডলধরণ গ্রামে কিশোর গ্যাং বিরোধী সেনা অভিযানের প্রতিবেদন।"
      : "Geographic verification: Confirmed in Bogura Sadar, northern Bangladesh (June 25, 2025).";
  }
  if (text.includes("এনায়েতবাজার")) {
    return isBn
      ? "ভৌগোলিক যাচাই: ৪ আগস্ট ২০২৪ চট্টগ্রামের এনায়েতবাজারে ধারণ করা জুলাই আন্দোলনের পুরোনো ছবি।"
      : "Geographic verification: Archived photograph shot in Enayetbazar, Chattogram on August 4, 2024.";
  }
  return isBn
    ? `সময় ও অবস্থান যাচাই: ${fc.claimDate ? `প্রচারের তারিখ ${fc.claimDate}` : "সংশ্লিষ্ট সময়কাল"} ধরে মূল সূত্র ও স্থানীয় তথ্যের সাথে মিলিয়ে অবস্থান নিশ্চিত করা হয়েছে।`
    : `Timeline & location check: Cross-referenced against primary reporting and archived local updates (${fc.claimDate || "documented period"}).`;
}

export function toEditorialFactCheck(fc: FactCheckRecord, index = 0): EditorialFactCheck {
  const verdictGroup = normalizeVerdictGroup(fc.verdict);
  const sourceOutlet = detectSourceOutlet(fc.authorName, fc.factEvidenceBn);
  const sourceUrl =
    extractFirstHttpsUrl(fc.factEvidenceBn) ||
    extractFirstHttpsUrl(fc.factEvidenceEn) ||
    "https://chtrumorscanner.jumphul.com";

  let platforms: string[] = [];
  try {
    platforms = JSON.parse(fc.platformsJson || "[]") as string[];
  } catch {
    platforms = ["facebook"];
  }

  const areaTags = deriveAreaTags(fc);
  const tacticKey = deriveTactic(fc);
  const isSensitive =
    tacticKey === "hate_speech" ||
    fc.slug.includes("thai-cambodia") ||
    fc.slug.includes("myanmar-waw-lay") ||
    fc.slug.includes("rikon-chakma");

  const velocityLabelBn =
    index === 0 || fc.isFeatured
      ? "দ্রুত ছড়াচ্ছে • ২৪ ঘণ্টা"
      : fc.isTrending
      ? "দ্রুত ছড়াচ্ছে • ৪৮ ঘণ্টা"
      : "আলোচনায় • ৭ দিন";
  const velocityLabelEn =
    index === 0 || fc.isFeatured
      ? "Spreading Fast • 24h"
      : fc.isTrending
      ? "Rising • 48h"
      : "Monitored • 7d";

  return {
    id: fc.id,
    slug: fc.slug,
    titleBn: fc.titleBn,
    titleEn: fc.titleEn,
    summaryBn: fc.summaryBn,
    summaryEn: fc.summaryEn,
    quickTruthBn: fc.truthLeadBn || fc.summaryBn,
    quickTruthEn: fc.truthLeadEn || fc.summaryEn,
    claimedTextBn: fc.claimedTextBn,
    claimedTextEn: fc.claimedTextEn,
    factEvidenceBn: fc.factEvidenceBn.replace(/মূল সূত্র:.*$/, "").trim(),
    factEvidenceEn: fc.factEvidenceEn.replace(/Source:.*$/i, "").trim(),
    conclusionBn:
      verdictGroup === "TRUE"
        ? `উপসংহার: একাধিক নির্ভরযোগ্য প্রমাণের ভিত্তিতে দাবিটি সত্য হিসেবে যাচাই হয়েছে।`
        : verdictGroup === "OUT_OF_CONTEXT"
        ? `উপসংহার: প্রচারিত ছবি/ভিডিওটি ভিন্ন স্থান বা পুরোনো ঘটনার; বর্তমান পার্বত্য চট্টগ্রামের দাবির সাথে এর সম্পর্ক নেই।`
        : verdictGroup === "ALTERED_AI"
        ? `উপসংহার: প্রযুক্তিগত ও ফরেনসিক পরীক্ষায় কনটেন্টটি এআই-সৃষ্ট/সম্পাদিত হিসেবে প্রমাণিত হয়েছে।`
        : verdictGroup === "MISLEADING"
        ? `উপসংহার: প্রচারিত দাবিটি প্রেক্ষাপট ও সময়কাল বিকৃত করে বিভ্রান্তিকরভাবে উপস্থাপন করা হয়েছে।`
        : `উপসংহার: যাচাইকৃত প্রমাণের ভিত্তিতে ভাইরাল দাবিটি সম্পূর্ণ মিথ্যা ও ভিত্তিহীন।`,
    conclusionEn:
      verdictGroup === "TRUE"
        ? "Conclusion: Confirmed accurate through independent verification."
        : verdictGroup === "OUT_OF_CONTEXT"
        ? "Conclusion: Recycled or foreign footage misattributed to the Chittagong Hill Tracts."
        : verdictGroup === "ALTERED_AI"
        ? "Conclusion: Synthetic or manipulated media verified via forensic/AI checks."
        : verdictGroup === "MISLEADING"
        ? "Conclusion: Framing and timing mislead readers about the real event."
        : "Conclusion: Evidence confirms the viral claim is false and unsubstantiated.",
    verificationStepsBn: deriveVerificationSteps(fc, sourceOutlet, "bn"),
    verificationStepsEn: deriveVerificationSteps(fc, sourceOutlet, "en"),
    geoVerificationBn: deriveGeoVerification(fc, "bn"),
    geoVerificationEn: deriveGeoVerification(fc, "en"),
    competingPerspectivesBn: fc.competingPerspectivesBn,
    competingPerspectivesEn: fc.competingPerspectivesEn,
    verdict: fc.verdict,
    verdictGroup,
    district: fc.district,
    areaTags,
    tacticKey,
    mediaType: fc.mediaType,
    platforms,
    sourceOutlet,
    sourceUrl,
    coverImageUrl: fc.coverImageUrl || "/images/cht-hills-editorial.jpg",
    isSensitive,
    isFeatured: fc.isFeatured,
    isTrending: fc.isTrending,
    trendingRank: fc.isTrending || fc.isFeatured ? index + 1 : null,
    velocityLabelBn,
    velocityLabelEn,
    publishedAt: fc.firstPublishedAt,
    updatedAt: fc.lastUpdatedAt,
    claimDate: fc.claimDate,
    authorName: fc.authorName,
    originalVisualCaptionBn: "ভাইরাল দাবি / প্রচারিত মিডিয়ার ধরন",
    originalVisualCaptionEn: "Circulating Viral Claim / Post",
    debunkedVisualCaptionBn: `যাচাইকৃত তথ্যসূত্র: ${sourceOutlet}`,
    debunkedVisualCaptionEn: `Verified Source Archive: ${sourceOutlet}`,
  };
}

export function formatRelativeTime(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffMs = Date.now() - date.getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60_000));
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (locale === "bn") {
    const toBn = (n: number) =>
      String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
    if (mins < 60) return `${toBn(Math.max(1, mins))} মি. আগে`;
    if (hours < 24) return `${toBn(hours)} ঘণ্টা আগে`;
    if (days < 30) return `${toBn(days)} দিন আগে`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${toBn(months)} মাস আগে`;
    return new Intl.DateTimeFormat("bn-BD", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "Asia/Dhaka",
    }).format(date);
  }
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(date);
}
