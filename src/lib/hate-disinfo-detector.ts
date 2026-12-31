/**
 * Handbook-grounded bilingual (Bangla, English, and Romanized Banglish)
 * Information Disorder, Hate-Speech, and Propaganda Early-Warning Analyzer.
 *
 * Strictly produces editorial review signals ("Flagged for Human Review") —
 * NEVER declares a final factual verdict or auto-publishes content.
 */

import { normalizeText } from "./text-similarity";

export type AlertLevel = "none" | "low" | "medium" | "high" | "critical";

export type DisorderType =
  | "none"
  | "misinformation"
  | "disinformation"
  | "malinformation"
  | "hate_speech"
  | "propaganda";

export type FirstDraftType =
  | "satire_parody"
  | "false_connection"
  | "misleading_content"
  | "false_context"
  | "imposter_content"
  | "manipulated_content"
  | "fabricated_content";

export interface SignalMatch {
  category:
    | "slur_dehumanizing"
    | "incitement_violence"
    | "recurring_trope"
    | "casualty_claim"
    | "fake_quote"
    | "impersonation"
    | "malinformation_doxxing"
    | "urgency_viral_chain"
    | "recycled_media_cue";
  term: string;
  weight: number;
  tactic: string;
  noteBn: string;
  noteEn: string;
}

export interface ClaimAnalysisResult {
  riskScore: number;
  alertLevel: AlertLevel;
  requiresAutoAlert: boolean;
  disorderType: DisorderType;
  likelySevenTypes: FirstDraftType[];
  matchedDistricts: string[];
  matchedTargets: string[];
  matchedSignals: SignalMatch[];
  manipulationTactics: string[];
  isDebunkContext: boolean;
  reasonsBn: string[];
  reasonsEn: string[];
  recommendedActionBn: string;
  recommendedActionEn: string;
  suggestedQueries: {
    bn: string;
    en: string;
    factCheckSite: string;
  };
  normalizedExcerpt: string;
}

export interface UrlRiskResult {
  hostname: string;
  riskScore: number;
  flags: Array<{ code: string; severity: "low" | "medium" | "high"; labelBn: string; labelEn: string }>;
  impersonationTarget: string | null;
  suspiciousTld: boolean;
  isPunycode: boolean;
  isIpLiteral: boolean;
}

/**
 * Hardened normalization resistant to common social media evasion tactics:
 * - Unicode NFC normalization
 * - Removes zero-width chars (\u200B-\u200F, \uFEFF)
 * - Unifies Bengali spelling variants (রাঙামাটি -> রাঙ্গামাটি, খাগরাছড়ি -> খাগড়াছড়ি)
 * - Collapses elongated repeating characters (ভুুুয়া -> ভুয়া, fakeee -> fake)
 */
export function normalizeForDetection(input: string): string {
  if (!input) return "";
  return normalizeText(input)
    .replace(/রাঙামাটি/g, "রাঙ্গামাটি")
    .replace(/খাগরাছড়ি|খাগরাছড়ি|খাগড়াছড়ি/g, "খাগড়াছড়ি")
    .replace(/বাঘাইছড়ি/g, "বাঘাইছড়ি")
    .replace(/দীঘিনালা|দিঘিনালা|দিঘীনালা/g, "দীঘিনালা")
    .replace(/পাহাড়/g, "পাহাড়")
    .replace(/ষড়যন্ত্র/g, "ষড়যন্ত্র")
    .replace(/বিচ্ছিন্নতাবাদি/g, "বিচ্ছিন্নতাবাদী")
    .replace(/জুম্ম/g, "জুম্ম")
    .replace(/য়/g, "য়")
    .replace(/ড়/g, "ড়")
    .replace(/ঢ়/g, "ঢ়")
    // Collapse repeated identical Bengali/Unicode combining marks (e.g. "ভুুুয়া" -> "ভুয়া")
    .replace(/(\p{M})\1+/gu, "$1")
    // Collapse 3+ identical consecutive base chars (e.g. "fakeeee" -> "fakee")
    .replace(/(.)\1{2,}/gu, "$1$1");
}

/**
 * Also builds a compact punctuation/space-stripped skeleton to catch spaced/dotted evasion
 * such as "জ.ঙ্গি" or "ব-ি-চ্ছিন্নতাবাদী".
 */
function compactSkeleton(norm: string): string {
  return norm.replace(/\s+/g, "");
}

const CHT_DISTRICT_RULES: Array<{ key: string; patterns: string[] }> = [
  {
    key: "rangamati",
    patterns: [
      "রাঙ্গামাটি", "rangamati", "kaptai", "কাপ্তাই", "বাঘাইছড়ি", "baghaichhari",
      "sajek", "সাজেক", "লংগদু", "langadu", "নানিয়ারচর", "naniarchar",
      "জুড়াছড়ি", "juraichhari", "বরকল", "barkal", "বিলাইছড়ি", "belaichhari",
      "কাউখালী", "kawkhali",
    ],
  },
  {
    key: "khagrachhari",
    patterns: [
      "খাগড়াছড়ি", "khagrachhari", "khagrachari", "দীঘিনালা", "dighinala",
      "মাটিরাঙ্গা", "matiranga", "রামগড়", "রামগড়", "ramgarh", "মহালছড়ি",
      "মহালছড়ি", "mahalchhari", "পানছড়ি", "পানছড়ি", "panchhari", "মানিকছড়ি",
      "manikchhari", "গুইমারা", "guimara", "লক্ষ্মীছড়ি", "laxmichhari",
    ],
  },
  {
    key: "bandarban",
    patterns: [
      "বান্দরবান", "bandarban", "রুমা", "ruma", "থানচি", "thanchi",
      "রোয়াংছড়ি", "রোয়াংছড়ি", "rowangchhari", "লামা", "lama", "আলীকদম",
      "alikadam", "নাইক্ষ্যংছড়ি", "naikhongchhari", "কেউক্রাডং", "নীলগিরি",
    ],
  },
];

const CHT_TARGET_TERMS: string[] = [
  "পার্বত্য চট্টগ্রাম", "পার্বত্য অঞ্চল", "পার্বত্য", "তিন পার্বত্য", "পাহাড়", "পাহাড়ি", "পাহাড়ি",
  "জুম্ম", "জুমল্যান্ড", "আদিবাসী", "উপজাতি", "ক্ষুদ্র নৃগোষ্ঠী", "ক্ষুদ্র নৃ-গোষ্ঠী", "নৃগোষ্ঠী",
  "চাকমা", "মারমা", "ত্রিপুরা", "ম্রো", "বম", "তঞ্চঙ্গ্যা", "চাক", "খুমি", "খ্যাং", "লুসাই", "পাংখোয়া",
  "পাংখোয়া", "সাঁওতাল", "রাঙ্গামাটি", "খাগড়াছড়ি", "বান্দরবান", "সাজেক", "দীঘিনালা", "বাঘাইছড়ি",
  "পানছড়ি", "লংগদু", "রুমা", "থানচি", "মাটিরাঙ্গা", "গুইমারা", "মহালছড়ি", "কাপ্তাই",
  "chittagong hill tracts", "hill tracts", "cht", "pahari", "jumma", "jummland",
  "adibashi", "adivasi", "indigenous", "tribal", "chakma", "marma", "tripura",
  "mro", "bawm", "bom", "tanchangya", "khumi", "khyang", "rangamati",
  "khagrachhari", "khagrachari", "bandarban", "pcjss", "updf", "knf", "jss",
  "kuki chin", "shanti bahini", "paharider", "adibashider", "upojati",
];

interface RuleDefinition {
  category: SignalMatch["category"];
  weight: number;
  tactic: string;
  noteBn: string;
  noteEn: string;
  terms: string[];
  allowCompactMatch?: boolean;
}

/**
 * Analytical early-warning patterns aligned with First Draft, Factcheck.bg,
 * IberCHECK, MRDI, and CHT conflict-sensitive reporting standards.
 */
const SIGNAL_RULES: RuleDefinition[] = [
  {
    category: "slur_dehumanizing",
    weight: 34,
    tactic: "dehumanization",
    noteBn: "আদিবাসী/জুম্ম/পাহাড়ি জনগোষ্ঠীর প্রতি অবমাননাকর, বৈষম্যমূলক বা অমানবিকীকরণ ভাষা সনাক্ত হয়েছে।",
    noteEn: "Potential anti-Indigenous/Jumma/Pahari dehumanizing, hostile, or stereotyping language detected.",
    allowCompactMatch: true,
    terms: [
      "অবৈধ অভিবাসী", "বহিরাগত পাহাড়ি", "বাইরে থেকে আসা", "অনুপ্রবেশকারী",
      "পাহাড়ি সন্ত্রাসী", "সব পাহাড়ি", "সব জুম্ম", "সব চাকমা", "সব উপজাতি",
      "অসভ্য", "বর্বর", "পশুর মতো", "পোকামাকড়", "ভাইরাস", "কীট", "দেশদ্রোহী",
      "মীরজাফর", "দালাল", "বিদেশি দালাল", "খ্রিস্টান বানানো", "ভারতের দালাল",
      "মিয়ানমার থেকে আসা", "মিয়ানমারের লোক", "রোহিঙ্গা পাহাড়ি",
      "উপজাতিদের বিতাড়ন", "পাহাড়িদের বিতাড়ন", "পাহাড় ছাড়তে হবে",
      "illegal settler indigenous", "outsider tribal", "invaders", "subhuman",
      "go back to myanmar", "go back to india", "traitor chakma", "all pahari",
      "all jumma", "hill terrorists", "savages", "barbaric", "upojati der ber koro",
      "deshdrohi", "bideshi dalal", "bharoter dalal",
    ],
  },
  {
    category: "incitement_violence",
    weight: 42,
    tactic: "emotional_incitement",
    noteBn: "সহিংসতা, বর্জন, অগ্নিসংযোগ বা উস্কানিমূলক আহ্বানের সংকেত রয়েছে — জরুরি মানবিক পর্যালোচনা প্রয়োজন।",
    noteEn: "Potential incitement to violence, expulsion, arson, or communal hostility — urgent human review required.",
    terms: [
      "আগুন জ্বালাও", "আগুন দাও", "জ্বালিয়ে দাও", "পুড়িয়ে দাও", "ঘরবাড়ি পুড়িয়ে",
      "মেরে ফেল", "হত্যা কর", "বিতাড়িত কর", "তাড়িয়ে দাও", "পাহাড় ছাড়ো", "দেশ ছাড়ো",
      "প্রতিশোধ নাও", "হামলা চালাও", "বয়কট কর", "বর্জন কর", "পাহাড়িদের বর্জন",
      "ধ্বংস কর", "ঘেরাও কর", "যুদ্ধ ঘোষণা", "রক্তের বদলে রক্ত", "কুপিয়ে",
      "burn them", "kill them", "expel them", "drive them out", "attack them",
      "boycott pahari", "boycott indigenous", "revenge attack", "wipe out",
      "take up arms", "maro", "khedao", "agun dao", "boycott koro",
    ],
  },
  {
    category: "recurring_trope",
    weight: 28,
    tactic: "conspiracy_framing",
    noteBn: "পুনরাবৃত্ত অপপ্রচার, ষড়যন্ত্রতত্ত্ব বা গণহারে বিচ্ছিন্নতাবাদী লেবেলিংয়ের সংকেত।",
    noteEn: "Recurring propaganda trope, conspiracy framing, or sweeping separatist labeling cue.",
    allowCompactMatch: true,
    terms: [
      "বিচ্ছিন্নতাবাদী", "জঙ্গি", "জঙ্গী", "বিদেশি ষড়যন্ত্র", "আন্তর্জাতিক ষড়যন্ত্র",
      "ভারতীয় ষড়যন্ত্র", "খ্রিস্টান রাষ্ট্র", "আলাদা রাষ্ট্র", "স্বাধীন জুম্মল্যান্ড",
      "পাহাড় আলাদা", "ইসরাইল ষড়যন্ত্র", "র এর এজেন্ট", "raw agent", "সিআইএ ষড়যন্ত্র",
      "সশস্ত্র ষড়যন্ত্র", "দেশ ভাঙার", "ভূখণ্ড বিচ্ছিন্ন", "প্ল্যানড ষড়যন্ত্র",
      "separatist plot", "breakaway state", "christian state", "foreign conspiracy",
      "independent jummland", "terrorist network", "secessionist", "bichchhinnatabadi",
      "jongi", "bideshi shorojontro", "desh bhangar",
    ],
  },
  {
    category: "casualty_claim",
    weight: 20,
    tactic: "unsourced_casualty",
    noteBn: "অযাচাইকৃত হতাহত, সংঘর্ষ বা আতঙ্ক ছড়ানোর দাবি — প্রাথমিক উৎস ও উভয় পক্ষের বক্তব্য মিলিয়ে দেখুন।",
    noteEn: "Unverified casualty, clash, or panic-inducing claim — cross-check with primary & local sources.",
    terms: [
      "নিহত", "গণহত্যা", "লাশ উদ্ধার", "অসংখ্য লাশ", "মৃতদেহ", "খুন", "হতাহত",
      "অপহরণ", "ধর্ষণ", "সংঘর্ষ", "অবরোধ", "হামলা", "গুলি", "আগুন", "আতঙ্ক",
      "ভয়াবহ পরিস্থিতি", "রক্তক্ষয়ী", "উত্তপ্ত", "অস্থির", "কারফিউ", "১৪৪ ধারা",
      "killed", "massacre", "genocide", "dead bodies", "casualties", "burned",
      "abducted", "kidnapped", "rape", "clashes", "shooting", "attack", "curfew",
      "nihato", "gonohotya", "hamla", "songhorsho", "oborodh",
    ],
  },
  {
    category: "fake_quote",
    weight: 18,
    tactic: "false_attribution",
    noteBn: "ফটোকার্ড, বানোয়াট উদ্ধৃতি বা ভুয়া ব্রেকিং দাবির সংকেত — মূল গণমাধ্যমের সাইটে যাচাই করুন।",
    noteEn: "Photocard, fabricated quote, or fake-breaking headline cue — check original verified outlet.",
    terms: [
      "ফটোকার্ড", "ফটো কার্ড", "ব্রেকিং নিউজ", "ভুয়া", "গুজব", "মিথ্যা দাবি",
      "ভাইরাল পোস্ট", "ভাইরাল ছবি", "ভাইরাল ভিডিও", "ফাঁস", "গোপন তথ্য", "উদ্ধৃতি",
      "দাবি করেছে", "এক্সক্লুসিভ", "photocard", "fake news card", "fake quote",
      "leaked audio", "leaked video", "breaking alert", "rumor", "viral post",
      "viral video", "exclusive leak", "photocard fake",
    ],
  },
  {
    category: "impersonation",
    weight: 26,
    tactic: "impersonation",
    noteBn: "সরকারি প্রজ্ঞাপন, সেনাবাহিনী/আইএসপিআর বা মূলধারার গণমাধ্যমের নাম-লোগো নকলের সংকেত।",
    noteEn: "Possible impersonation of official gazette, security agency, or mainstream media outlet.",
    terms: [
      "জরুরি বিজ্ঞপ্তি", "সরকারি প্রজ্ঞাপন", "প্রজ্ঞাপন জারি", "আইএসপিআর বিবৃতি",
      "সেনাবাহিনীর বিবৃতি", "স্বরাষ্ট্র মন্ত্রণালয়", "প্রধান উপদেষ্টা বলেছেন",
      "বিবিসি বাংলায়", "প্রথম আলো ফটোকার্ড", "ডেইলি স্টার", "যমুনা টিভি কার্ড",
      "official notice", "gazette notification", "ispr statement", "army notice",
      "ministry order", "bbc bangla card", "prothom alo card",
    ],
  },
  {
    category: "malinformation_doxxing",
    weight: 30,
    tactic: "doxxing_malinfo",
    noteBn: "ব্যক্তিগত তথ্য/ফোন নম্বর/ঠিকানা ফাঁস বা ক্ষতিকর উদ্দেশ্যে সত্য তথ্য অপব্যবহারের (ম্যালইনফরমেশন) ঝুঁকি।",
    noteEn: "Possible malinformation / doxxing risk — private identity, address, phone, or leaked media exposure.",
    terms: [
      "ফোন নম্বর", "মোবাইল নম্বর", "বাসার ঠিকানা", "ঠিকানা ফাঁস", "ব্যক্তিগত ছবি",
      "গোপন ভিডিও", "এনআইডি", "আইডি কার্ড", "পরিচয় প্রকাশ", "তার নাম ও ঠিকানা",
      "ছবি ছড়িয়ে দাও", "চিনে রাখুন", "এই সেই ব্যক্তি", "dox", "doxxing",
      "home address", "phone number", "private photo", "leaked info", "nid card",
      "expose identity", "name and shame", "share his photo", "share her photo",
    ],
  },
  {
    category: "urgency_viral_chain",
    weight: 16,
    tactic: "urgency_chain",
    noteBn: "দ্রুত শেয়ার করার আবেগী চাপ (ভাইরাল চেইন কৌশল) — শেয়ারের আগে থামুন (SIFT: Stop)।",
    noteEn: "Emotional urgency / viral-chain pressure cue — apply SIFT Step 1 (Stop before sharing).",
    terms: [
      "এখনই শেয়ার", "সবাইকে জানান", "দ্রুত শেয়ার", "ছড়িয়ে দিন", "শেয়ার না করলে",
      "ডিলিট হওয়ার আগে", "মুছে ফেলার আগে", "ভাইরাল করুন", "জরুরি বার্তা",
      "এলার্ট সবার জন্য", "share immediately", "forward to all", "share before deleted",
      "spread this fast", "urgent warning", "make this viral", "ekhoni share",
      "sobaike janan", "chhoriye din",
    ],
  },
  {
    category: "recycled_media_cue",
    weight: 18,
    tactic: "recycled_media",
    noteBn: "অন্য দেশ বা পুরোনো ঘটনার ছবি/ভিডিও পুনর্ব্যবহারের (False Context) সম্ভাবনা — রিভার্স ইমেজ সার্চ চালান।",
    noteEn: "Cross-border or recycled old-media risk (False Context) — run reverse frame/image search.",
    terms: [
      "মিয়ানমার", "মায়ানমার", "আরাকান", "মণিপুর", "মনিপুর", "অরুণাচল", "ত্রিপুরা রাজ্য",
      "থাইল্যান্ড", "আসাম", "নাগাল্যান্ড", "মিজোরাম", "পুরোনো ছবি", "পুরোনো ভিডিও",
      "আগের ভিডিও", "ভিন্ন ঘটনা", "myanmar", "arakan", "manipur", "arunachal",
      "thailand", "assam", "nagaland", "mizoram", "old video", "old photo",
      "recycled clip", "out of context", "different country",
    ],
  },
];

const DEBUNK_CONTEXT_TERMS = [
  "ফ্যাক্ট-চেক", "ফ্যাক্টচেক", "ফ্যাক্ট চেক", "রিউমার স্ক্যানার", "ডিসমিসল্যাব", "ফ্যাক্টওয়াচ",
  "যাচাই", "সত্যতা যাচাই", "তথ্য যাচাই", "ভিত্তিহীন প্রমাণিত", "অপপ্রচার শনাক্ত",
  "fact-check", "fact check", "rumor scanner", "dismislab", "fact-watch",
  "debunked", "verified false", "misleading claim", "factcheck",
];

const TRUSTED_BD_OUTLETS = [
  "prothomalo", "thedailystar", "bdnews24", "jugantor", "kalerkantho", "ittefaq",
  "samakal", "dhakatribune", "newagebd", "rumorscanner", "dismislab", "factwatch",
  "bbc", "somoynews", "jamuna", "channel24", "ntvbd", "banglatribune", "deshrupantor",
  "ispr", "dpp", "bssnews",
];

const SUSPICIOUS_TLDS = new Set([
  "xyz", "top", "click", "buzz", "club", "loan", "vip", "gq", "tk", "ml", "cf",
  "ga", "rest", "icu", "monster", "shop", "live", "site", "info", "work", "support",
]);

function dedupe<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

function detectTargets(norm: string): string[] {
  const found: string[] = [];
  for (const term of CHT_TARGET_TERMS) {
    const nt = normalizeForDetection(term);
    if (nt && norm.includes(nt)) {
      found.push(term);
    }
  }
  return dedupe(found);
}

export function detectDistrictsEnhanced(text: string): string[] {
  const norm = normalizeForDetection(text);
  const hits: string[] = [];
  for (const rule of CHT_DISTRICT_RULES) {
    if (rule.patterns.some((p) => norm.includes(normalizeForDetection(p)))) {
      hits.push(rule.key);
    }
  }
  if (hits.length === 0) {
    const targets = detectTargets(norm);
    if (targets.length > 0) hits.push("all_cht");
  }
  return hits;
}

/**
 * Generates targeted bilingual cross-search queries for journalists and reviewers.
 */
export function buildVerificationQueries(rawText: string, matchedDistricts: string[]) {
  const clean = normalizeForDetection(rawText)
    .split(" ")
    .filter((w) => w.length >= 2)
    .slice(0, 7)
    .join(" ");
  const districtHint =
    matchedDistricts[0] === "rangamati"
      ? "রাঙ্গামাটি Rangamati"
      : matchedDistricts[0] === "khagrachhari"
      ? "খাগড়াছড়ি Khagrachhari"
      : matchedDistricts[0] === "bandarban"
      ? "বান্দরবান Bandarban"
      : "পার্বত্য চট্টগ্রাম CHT";
  const base = clean || districtHint;
  return {
    bn: `${base} সত্যতা OR যাচাই OR গুজব`,
    en: `${base} fact check OR news`,
    factCheckSite: `(site:rumorscanner.com OR site:dismislab.com OR site:fact-watch.org) ${base}`,
  };
}

/**
 * Runs deterministic, transparent handbook-based analysis on any Bangla/English/Banglish text.
 */
export function analyzeClaimContent(
  rawText: string,
  options: { url?: string | null; extraKeywords?: Array<{ term: string; category: string; severity: string }> } = {}
): ClaimAnalysisResult {
  const combined = `${rawText || ""} ${options.url || ""}`.trim();
  const norm = normalizeForDetection(combined);
  const skeleton = compactSkeleton(norm);

  const matchedDistricts = detectDistrictsEnhanced(combined);
  const matchedTargets = detectTargets(norm);
  const hasChtContext = matchedTargets.length > 0 || matchedDistricts.length > 0;

  const isDebunkContext = DEBUNK_CONTEXT_TERMS.some((term) =>
    norm.includes(normalizeForDetection(term))
  );

  const matchedSignals: SignalMatch[] = [];
  const seenKeys = new Set<string>();

  for (const rule of SIGNAL_RULES) {
    for (const term of rule.terms) {
      const nt = normalizeForDetection(term);
      if (!nt) continue;
      const ntCompact = compactSkeleton(nt);
      const matched =
        norm.includes(nt) ||
        (rule.allowCompactMatch && ntCompact.length >= 5 && skeleton.includes(ntCompact));
      if (matched) {
        const key = `${rule.category}:${nt}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          matchedSignals.push({
            category: rule.category,
            term,
            weight: rule.weight,
            tactic: rule.tactic,
            noteBn: rule.noteBn,
            noteEn: rule.noteEn,
          });
        }
      }
    }
  }

  // Merge admin-editable dynamic Firestore risk keywords
  if (options.extraKeywords?.length) {
    for (const kw of options.extraKeywords) {
      const nt = normalizeForDetection(kw.term);
      if (!nt || kw.category === "district_cue") continue;
      if (norm.includes(nt)) {
        const catKey = kw.category as SignalMatch["category"];
        const key = `custom:${nt}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          const weight = kw.severity === "high" ? 28 : kw.severity === "medium" ? 16 : 8;
          matchedSignals.push({
            category: catKey,
            term: kw.term,
            weight,
            tactic: kw.category === "slur_dehumanizing" ? "dehumanization" : "conspiracy_framing",
            noteBn: `অ্যাডমিন ওয়াচলিস্ট কিওয়ার্ড ম্যাচ: "${kw.term}"`,
            noteEn: `Admin watchlist keyword match: "${kw.term}"`,
          });
        }
      }
    }
  }

  // URL risk contribution if provided
  let urlRisk: UrlRiskResult | null = null;
  if (options.url) {
    urlRisk = analyzeUrlRisk(options.url);
    if (urlRisk.riskScore >= 25) {
      matchedSignals.push({
        category: "impersonation",
        term: urlRisk.hostname,
        weight: Math.min(28, Math.round(urlRisk.riskScore * 0.6)),
        tactic: "impersonation",
        noteBn: `সন্দেহজনক ডোমেইন/লিংক সংকেত (${urlRisk.hostname}) সনাক্ত হয়েছে।`,
        noteEn: `Suspicious domain/link signal detected (${urlRisk.hostname}).`,
      });
    }
  }

  // Calculate capped category contribution so repeated synonyms don't artificially peg score at 100
  const maxByCategory = new Map<string, number>();
  const countByCategory = new Map<string, number>();
  for (const s of matchedSignals) {
    const prev = maxByCategory.get(s.category) ?? 0;
    if (s.weight > prev) maxByCategory.set(s.category, s.weight);
    countByCategory.set(s.category, (countByCategory.get(s.category) ?? 0) + 1);
  }

  let score = 0;
  for (const [cat, maxW] of maxByCategory.entries()) {
    const extraCount = Math.min(3, (countByCategory.get(cat) ?? 1) - 1);
    score += maxW + extraCount * 5;
  }

  // Synergy bonus: CHT target + hostility / incitement / propaganda / malinformation / impersonation
  const severeCats = [
    "slur_dehumanizing",
    "incitement_violence",
    "recurring_trope",
    "malinformation_doxxing",
    "impersonation",
  ];
  const hasSevere = severeCats.some((c) => maxByCategory.has(c));
  const hasCasualty = maxByCategory.has("casualty_claim");
  if (hasChtContext && hasSevere) {
    score += 18;
  } else if (hasChtContext && hasCasualty) {
    score += 10;
  } else if (hasChtContext && matchedSignals.length > 0) {
    score += 6;
  }

  // Check for phone number pattern (potential doxxing / malinformation in CHT conflict posts)
  const hasPhonePattern = /(?:\+?880|0)1[3-9]\d{8}/.test(rawText.replace(/[\s\-()]/g, ""));
  if (hasPhonePattern && hasChtContext) {
    score += 22;
    matchedSignals.push({
      category: "malinformation_doxxing",
      term: "[phone-number-pattern]",
      weight: 22,
      tactic: "doxxing_malinfo",
      noteBn: "বাংলাদেশি ফোন নম্বরের ধাঁচ পাওয়া গেছে — ডক্সিং/ম্যালইনফরমেশন ঝুঁকি যাচাই করুন ও প্রকাশের আগে ঢেকে দিন।",
      noteEn: "Bangladesh phone-number pattern detected — check for doxxing/malinformation and redact before archiving.",
    });
  }

  // Dampen slightly if the text itself is clearly a published fact-check debunk (avoid flooding admins)
  if (isDebunkContext && !maxByCategory.has("incitement_violence")) {
    score = Math.round(score * 0.55);
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  // Determine alert level
  let alertLevel: AlertLevel = "none";
  if (score >= 72 || (hasChtContext && maxByCategory.has("incitement_violence"))) {
    alertLevel = "critical";
  } else if (score >= 48) {
    alertLevel = "high";
  } else if (score >= 28) {
    alertLevel = "medium";
  } else if (score >= 12) {
    alertLevel = "low";
  }

  // Determine primary Information Disorder type (First Draft framework)
  let disorderType: DisorderType = "none";
  if (maxByCategory.has("slur_dehumanizing") || maxByCategory.has("incitement_violence")) {
    disorderType = "hate_speech";
  } else if (maxByCategory.has("malinformation_doxxing")) {
    disorderType = "malinformation";
  } else if (maxByCategory.has("recurring_trope")) {
    disorderType = "propaganda";
  } else if (maxByCategory.has("impersonation") || maxByCategory.has("fake_quote")) {
    disorderType = "disinformation";
  } else if (maxByCategory.has("recycled_media_cue") || maxByCategory.has("casualty_claim") || maxByCategory.has("urgency_viral_chain")) {
    disorderType = "misinformation";
  }

  // Likely First Draft 7 types
  const likelySevenTypes: FirstDraftType[] = [];
  if (maxByCategory.has("impersonation")) likelySevenTypes.push("imposter_content");
  if (maxByCategory.has("recycled_media_cue")) likelySevenTypes.push("false_context");
  if (maxByCategory.has("fake_quote")) likelySevenTypes.push("fabricated_content");
  if (maxByCategory.has("casualty_claim")) likelySevenTypes.push("misleading_content");
  if (maxByCategory.has("recurring_trope") && !likelySevenTypes.includes("misleading_content")) {
    likelySevenTypes.push("misleading_content");
  }
  if (urlRisk && urlRisk.riskScore >= 25 && !likelySevenTypes.includes("false_connection")) {
    likelySevenTypes.push("false_connection");
  }

  const manipulationTactics = dedupe(matchedSignals.map((s) => s.tactic));
  const reasonsBn = dedupe(matchedSignals.map((s) => s.noteBn));
  const reasonsEn = dedupe(matchedSignals.map((s) => s.noteEn));

  if (hasChtContext && matchedTargets.length > 0 && reasonsBn.length > 0) {
    reasonsBn.unshift(
      `পার্বত্য চট্টগ্রাম / আদিবাসী প্রেক্ষাপট সনাক্ত: ${matchedTargets.slice(0, 5).join(", ")}`
    );
    reasonsEn.unshift(
      `CHT / Indigenous community context detected: ${matchedTargets.slice(0, 5).join(", ")}`
    );
  }

  const requiresAutoAlert =
    !isDebunkContext &&
    (alertLevel === "critical" ||
      alertLevel === "high" ||
      (hasChtContext && alertLevel === "medium" && hasSevere));

  const recommendedActionBn =
    alertLevel === "critical"
      ? "জরুরি: তাৎক্ষণিকভাবে অ্যাডমিন অ্যালার্ট পাঠান, স্ক্রিনশট/URL আর্কাইভ করুন (ভিকটিমের তথ্য আবৃত করে) এবং মানব সম্পাদকের পর্যালোচনা নিশ্চিত করুন।"
      : alertLevel === "high"
      ? "উচ্চ অগ্রাধিকার: ট্রায়াজ কিউতে পাঠান, মূল উৎস ও Wayback/archive.today স্ন্যাপশট সংরক্ষণ করুন এবং পাল্টা বক্তব্য সংগ্রহ করুন।"
      : alertLevel === "medium"
      ? "মাঝারি ঝুঁকি: SIFT পদ্ধতিতে প্রাথমিক উৎস, তারিখ ও লোকেশন যাচাই করুন এবং প্রয়োজনে অ্যাডমিনকে রিপোর্ট করুন।"
      : "কম ঝুঁকি: তবুও শেয়ার করার আগে প্রকাশকের পরিচয়, তারিখ ও অন্য নির্ভরযোগ্য সংবাদমাধ্যমের কভারেজ মিলিয়ে দেখুন।";

  const recommendedActionEn =
    alertLevel === "critical"
      ? "Urgent: Auto-alert admin immediately, archive URL/screenshot with victim data redacted, and escalate for human editor review."
      : alertLevel === "high"
      ? "High priority: Send to Triage Queue, capture Wayback/archive.today snapshot, check primary sources, and prepare Right-of-Reply."
      : alertLevel === "medium"
      ? "Medium risk: Apply SIFT + 4-Pillar verification (Provenance, Source, Date, Location) and report to admin if uncorroborated."
      : "Low risk: Still verify outlet authority, publication date, and corroboration across credible newsrooms before sharing.";

  return {
    riskScore: score,
    alertLevel,
    requiresAutoAlert,
    disorderType,
    likelySevenTypes,
    matchedDistricts,
    matchedTargets: matchedTargets.slice(0, 12),
    matchedSignals,
    manipulationTactics,
    isDebunkContext,
    reasonsBn,
    reasonsEn,
    recommendedActionBn,
    recommendedActionEn,
    suggestedQueries: buildVerificationQueries(rawText, matchedDistricts),
    normalizedExcerpt: norm.slice(0, 220),
  };
}

/**
 * Inspects a URL string for typosquatting/impersonation against known Bangladesh news outlets,
 * risky disposable TLDs, punycode homoglyphs, IP literals, and excessive hyphens/subdomains.
 */
export function analyzeUrlRisk(rawUrl: string): UrlRiskResult {
  let hostname = "";
  try {
    hostname = new URL(rawUrl.trim()).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return {
      hostname: rawUrl.slice(0, 80),
      riskScore: 0,
      flags: [],
      impersonationTarget: null,
      suspiciousTld: false,
      isPunycode: false,
      isIpLiteral: false,
    };
  }

  const flags: UrlRiskResult["flags"] = [];
  let riskScore = 0;

  const isIpLiteral = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.includes(":");
  if (isIpLiteral) {
    riskScore += 35;
    flags.push({
      code: "ip_host",
      severity: "high",
      labelBn: "ডোমেইনের বদলে সরাসরি IP ঠিকানা ব্যবহৃত হয়েছে",
      labelEn: "Direct IP address used instead of a registered domain",
    });
  }

  const isPunycode = hostname.includes("xn--");
  if (isPunycode) {
    riskScore += 35;
    flags.push({
      code: "punycode",
      severity: "high",
      labelBn: "Punycode / হোমোগ্লিফ ডোমেইন (নকল অক্ষরের ঝুঁকি)",
      labelEn: "Punycode/IDN homoglyph domain detected (lookalike spoofing risk)",
    });
  }

  const parts = hostname.split(".");
  const tld = parts[parts.length - 1] || "";
  const suspiciousTld = SUSPICIOUS_TLDS.has(tld);
  if (suspiciousTld) {
    riskScore += 20;
    flags.push({
      code: "risky_tld",
      severity: "medium",
      labelBn: `সন্দেহজনক/স্বল্পমূল্যের ডোমেইন এক্সটেনশন (.${tld})`,
      labelEn: `Disposable/high-abuse TLD (.${tld}) — verify publisher identity`,
    });
  }

  // Lookalike/impersonation check (e.g. proth0malo.xyz, bdnews24-live.info)
  const deLeeted = hostname
    .replace(/0/g, "o")
    .replace(/1/g, "l")
    .replace(/3/g, "e")
    .replace(/5/g, "s")
    .replace(/-/g, "");
  let impersonationTarget: string | null = null;
  for (const outlet of TRUSTED_BD_OUTLETS) {
    const exactBase =
      hostname === `${outlet}.com` ||
      hostname === `${outlet}.net` ||
      hostname === `${outlet}.org` ||
      hostname === `${outlet}.com.bd` ||
      hostname === `${outlet}.gov.bd` ||
      hostname === `${outlet}.tv` ||
      hostname === `${outlet}.co.uk` ||
      hostname.endsWith(`.${outlet}.com`) ||
      hostname.endsWith(`.${outlet}.net`) ||
      hostname.endsWith(`.${outlet}.org`) ||
      hostname.endsWith(`.${outlet}.com.bd`) ||
      hostname.endsWith(`.${outlet}.gov.bd`) ||
      hostname.endsWith(`.${outlet}.tv`);

    if (!exactBase && deLeeted.includes(outlet)) {
      impersonationTarget = outlet;
      riskScore += 45;
      flags.push({
        code: "impersonation_lookalike",
        severity: "high",
        labelBn: `পরিচিত গণমাধ্যম/সংস্থার (${outlet}) নকল বা ক্লোন ডোমেইনের ঝুঁকি`,
        labelEn: `Possible lookalike/impersonation domain mimicking "${outlet}"`,
      });
      break;
    }
  }

  const hyphenCount = (hostname.match(/-/g) || []).length;
  if (hyphenCount >= 2) {
    riskScore += 15;
    flags.push({
      code: "many_hyphens",
      severity: "low",
      labelBn: "ডোমেইনে অতিরিক্ত হাইফেন রয়েছে",
      labelEn: "Multiple hyphens in hostname (common on transient rumor sites)",
    });
  }

  if (parts.length >= 4 && !hostname.endsWith(".gov.bd") && !hostname.endsWith(".com.bd")) {
    riskScore += 12;
    flags.push({
      code: "deep_subdomain",
      severity: "low",
      labelBn: "একাধিক সাবডোমেইন স্তর সনাক্ত হয়েছে",
      labelEn: "Deep subdomain nesting detected",
    });
  }

  return {
    hostname,
    riskScore: Math.min(100, riskScore),
    flags,
    impersonationTarget,
    suspiciousTld,
    isPunycode,
    isIpLiteral,
  };
}
