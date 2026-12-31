export type Locale = "bn" | "en";

export const VERDICT_KEYS = [
  "FALSE",
  "MISLEADING",
  "ALTERED_AI",
  "OUT_OF_CONTEXT",
  "FAKE_PHOTOCARD",
  "SATIRE_AS_FACT",
  "DISPUTED_UNVERIFIED",
  "NEEDS_CONTEXT",
  "TRUE",
] as const;

export type VerdictKey = (typeof VERDICT_KEYS)[number];

export interface VerdictMeta {
  key: VerdictKey;
  labelBn: string;
  labelEn: string;
  shortBn: string;
  shortEn: string;
  descriptionBn: string;
  descriptionEn: string;
  badgeClass: string;
  dotColor: string;
  chartColor: string;
  schemaRatingValue: number; // 1 (False) to 5 (True)
  schemaAlternateName: string;
}

export const VERDICTS: Record<VerdictKey, VerdictMeta> = {
  FALSE: {
    key: "FALSE",
    labelBn: "মিথ্যা",
    labelEn: "False",
    shortBn: "মিথ্যা",
    shortEn: "FALSE",
    descriptionBn: "যাচাইকৃত প্রমাণে দাবিটি সম্পূর্ণ ভিত্তিহীন বা অসত্য প্রমাণিত হয়েছে।",
    descriptionEn: "Verified evidence proves the claim is entirely baseless or fabricated.",
    badgeClass: "bg-red-700 text-white border-red-800 dark:bg-red-600 dark:border-red-500",
    dotColor: "#b91c1c",
    chartColor: "#dc2626",
    schemaRatingValue: 1,
    schemaAlternateName: "False",
  },
  MISLEADING: {
    key: "MISLEADING",
    labelBn: "বিভ্রান্তিকর",
    labelEn: "Misleading",
    shortBn: "বিভ্রান্তিকর",
    shortEn: "MISLEADING",
    descriptionBn: "তথ্যের কিছু অংশ সত্য হলেও উপস্থাপনা, শিরোনাম বা অসম্পূর্ণ তথ্য ভুল ধারণা সৃষ্টি করে।",
    descriptionEn: "Contains a kernel of truth, but framing, omission, or headline creates a false impression.",
    badgeClass: "bg-amber-700 text-white border-amber-800 dark:bg-amber-600 dark:border-amber-500",
    dotColor: "#b45309",
    chartColor: "#d97706",
    schemaRatingValue: 2,
    schemaAlternateName: "Misleading",
  },
  ALTERED_AI: {
    key: "ALTERED_AI",
    labelBn: "সম্পাদিত / এআই-সৃষ্ট",
    labelEn: "Altered / AI-Generated",
    shortBn: "এআই / সম্পাদিত",
    shortEn: "ALTERED / AI",
    descriptionBn: "ছবি, ভিডিও বা অডিও ডিজিটালি সম্পাদিত কিংবা কৃত্রিম বুদ্ধিমত্তা (AI) দিয়ে তৈরি।",
    descriptionEn: "Image, video, or audio was digitally manipulated or synthetically generated using AI.",
    badgeClass: "bg-violet-800 text-white border-violet-900 dark:bg-violet-600 dark:border-violet-500",
    dotColor: "#6d28d9",
    chartColor: "#7c3aed",
    schemaRatingValue: 1,
    schemaAlternateName: "Altered / AI-Generated",
  },
  OUT_OF_CONTEXT: {
    key: "OUT_OF_CONTEXT",
    labelBn: "ভিন্ন প্রেক্ষাপট / পুরোনো বা বিদেশি মিডিয়া",
    labelEn: "Out of Context / Recycled",
    shortBn: "ভিন্ন প্রেক্ষাপট",
    shortEn: "OUT OF CONTEXT",
    descriptionBn: "পুরোনো ঘটনা অথবা অন্য দেশ/অঞ্চলের (যেমন মিয়ানমার, থাইল্যান্ড, ভারত) ছবি বা ভিডিও পার্বত্য চট্টগ্রামের বলে প্রচার করা হয়েছে।",
    descriptionEn: "Old footage or media from another region/country (e.g., Myanmar, Thailand, India) is shared as a current CHT incident.",
    badgeClass: "bg-orange-700 text-white border-orange-800 dark:bg-orange-600 dark:border-orange-500",
    dotColor: "#c2410c",
    chartColor: "#ea580c",
    schemaRatingValue: 2,
    schemaAlternateName: "Out of Context",
  },
  FAKE_PHOTOCARD: {
    key: "FAKE_PHOTOCARD",
    labelBn: "ভুয়া ফটোকার্ড",
    labelEn: "Fake Photocard",
    shortBn: "ভুয়া ফটোকার্ড",
    shortEn: "FAKE PHOTOCARD",
    descriptionBn: "কোনো মূলধারার গণমাধ্যম বা সংস্থার লোগো/টেমপ্লেট নকল করে বানোয়াট ফটোকার্ড বা উদ্ধৃতি তৈরি করা হয়েছে।",
    descriptionEn: "A fabricated graphic impersonating a news outlet's template or logo with an unauthentic headline or quote.",
    badgeClass: "bg-rose-800 text-white border-rose-900 dark:bg-rose-600 dark:border-rose-500",
    dotColor: "#9f1239",
    chartColor: "#e11d48",
    schemaRatingValue: 1,
    schemaAlternateName: "Fake Photocard",
  },
  SATIRE_AS_FACT: {
    key: "SATIRE_AS_FACT",
    labelBn: "ব্যঙ্গচিত্রকে সত্য বলে প্রচার",
    labelEn: "Satire as Fact",
    shortBn: "ব্যঙ্গচিত্র",
    shortEn: "SATIRE",
    descriptionBn: "রসাত্মক বা ব্যঙ্গাত্মক পোস্টকে বাস্তব সংবাদ হিসেবে ছড়ানো হয়েছে।",
    descriptionEn: "Satirical or parody content circulated as genuine factual news.",
    badgeClass: "bg-fuchsia-800 text-white border-fuchsia-900 dark:bg-fuchsia-600 dark:border-fuchsia-500",
    dotColor: "#86198f",
    chartColor: "#a21caf",
    schemaRatingValue: 2,
    schemaAlternateName: "Satire Presented as Fact",
  },
  DISPUTED_UNVERIFIED: {
    key: "DISPUTED_UNVERIFIED",
    labelBn: "অযাচাইকৃত / বিতর্কিত",
    labelEn: "Disputed / Unverified",
    shortBn: "অযাচাইকৃত",
    shortEn: "DISPUTED",
    descriptionBn: "স্বাধীনভাবে নিশ্চিত করা যায়নি অথবা সরকারি, স্থানীয় ও আঞ্চলিক সূত্রের বক্তব্যে পরস্পরবিরোধিতা রয়েছে।",
    descriptionEn: "Cannot be independently verified yet, or official, local council, and regional accounts conflict.",
    badgeClass: "bg-slate-700 text-white border-slate-800 dark:bg-slate-600 dark:border-slate-500",
    dotColor: "#334155",
    chartColor: "#64748b",
    schemaRatingValue: 3,
    schemaAlternateName: "Disputed / Unverified",
  },
  NEEDS_CONTEXT: {
    key: "NEEDS_CONTEXT",
    labelBn: "প্রেক্ষাপট প্রয়োজন",
    labelEn: "Needs Context",
    shortBn: "প্রেক্ষাপট প্রয়োজন",
    shortEn: "NEEDS CONTEXT",
    descriptionBn: "তথ্যটি আংশিক সঠিক হতে পারে, তবে সঠিক বোঝার জন্য গুরুত্বপূর্ণ প্রেক্ষাপট ও সময়কাল জানা জরুরি।",
    descriptionEn: "Partially accurate but requires critical timeline, policy, or regional context to avoid misinterpretation.",
    badgeClass: "bg-sky-800 text-white border-sky-900 dark:bg-sky-600 dark:border-sky-500",
    dotColor: "#075985",
    chartColor: "#0284c7",
    schemaRatingValue: 3,
    schemaAlternateName: "Needs Context",
  },
  TRUE: {
    key: "TRUE",
    labelBn: "সত্য",
    labelEn: "True",
    shortBn: "সত্য",
    shortEn: "TRUE",
    descriptionBn: "একাধিক নির্ভরযোগ্য ও স্বাধীন প্রমাণে দাবিটি সত্য হিসেবে নিশ্চিত হয়েছে।",
    descriptionEn: "Confirmed accurate through multiple credible, independent sources and primary records.",
    badgeClass: "bg-emerald-800 text-white border-emerald-900 dark:bg-emerald-600 dark:border-emerald-500",
    dotColor: "#065f46",
    chartColor: "#059669",
    schemaRatingValue: 5,
    schemaAlternateName: "True",
  },
};

export const DISTRICTS = [
  { key: "rangamati", labelBn: "রাঙ্গামাটি", labelEn: "Rangamati" },
  { key: "khagrachhari", labelBn: "খাগড়াছড়ি", labelEn: "Khagrachhari" },
  { key: "bandarban", labelBn: "বান্দরবান", labelEn: "Bandarban" },
  { key: "all_cht", labelBn: "সমগ্র পার্বত্য চট্টগ্রাম", labelEn: "All CHT" },
  { key: "national", labelBn: "জাতীয় ও প্রবাসী", labelEn: "National / Diaspora" },
] as const;

export type DistrictKey = (typeof DISTRICTS)[number]["key"];

export const TOPIC_FILTERS = [
  { key: "rangamati", labelBn: "রাঙ্গামাটি", labelEn: "Rangamati", kind: "district" },
  { key: "khagrachhari", labelBn: "খাগড়াছড়ি", labelEn: "Khagrachhari", kind: "district" },
  { key: "bandarban", labelBn: "বান্দরবান", labelEn: "Bandarban", kind: "district" },
  { key: "national_media", labelBn: "জাতীয় গণমাধ্যম", labelEn: "National Media", kind: "topic" },
  { key: "social_media", labelBn: "সামাজিক মাধ্যম", labelEn: "Social Media", kind: "topic" },
  { key: "ai_manipulated", labelBn: "এআই / সম্পাদিত মিডিয়া", labelEn: "AI / Manipulated Media", kind: "topic" },
  { key: "fake_photocard", labelBn: "ভুয়া ফটোকার্ড", labelEn: "Fake Photocards", kind: "topic" },
  { key: "ethnic_hate_speech", labelBn: "বিদ্বেষমূলক বক্তব্য", labelEn: "Ethnic Hate Speech", kind: "topic" },
  { key: "recycled_foreign_clip", labelBn: "পুরোনো / বিদেশি ক্লিপ", labelEn: "Recycled Foreign Clips", kind: "topic" },
  { key: "security_official", labelBn: "নিরাপত্তা ও সরকারি বিবৃতি", labelEn: "Security & Official Statements", kind: "topic" },
] as const;

export const PLATFORMS = [
  { key: "facebook", labelBn: "ফেসবুক", labelEn: "Facebook", color: "#1d4ed8" },
  { key: "youtube", labelBn: "ইউটিউব", labelEn: "YouTube", color: "#dc2626" },
  { key: "x", labelBn: "এক্স (টুইটার)", labelEn: "X (Twitter)", color: "#334155" },
  { key: "tiktok", labelBn: "টিকটক", labelEn: "TikTok", color: "#0f766e" },
  { key: "mainstream_media", labelBn: "মূলধারার / অনলাইন মিডিয়া", labelEn: "Mainstream / Online Media", color: "#7c3aed" },
  { key: "messaging", labelBn: "মেসেজিং অ্যাপ", labelEn: "WhatsApp / Telegram", color: "#059669" },
] as const;

export const MEDIA_TYPES = [
  { key: "photocard", labelBn: "ফটোকার্ড", labelEn: "Photocard" },
  { key: "image", labelBn: "ছবি", labelEn: "Image" },
  { key: "video", labelBn: "ভিডিও", labelEn: "Video" },
  { key: "text_quote", labelBn: "লেখা / উদ্ধৃতি", labelEn: "Text / Quote" },
  { key: "news_article", labelBn: "সংবাদ প্রতিবেদন", labelEn: "News Article" },
  { key: "audio", labelBn: "অডিও", labelEn: "Audio" },
  { key: "mixed", labelBn: "মিশ্র", labelEn: "Mixed Media" },
] as const;

export const TRIAGE_STATUSES = [
  { key: "new", labelBn: "নতুন", labelEn: "New" },
  { key: "investigating", labelBn: "তদন্তাধীন", labelEn: "Investigating" },
  { key: "needs_second_review", labelBn: "দ্বিতীয় পর্যালোচনা", labelEn: "Needs Second Review" },
  { key: "published", labelBn: "প্রকাশিত", labelEn: "Published" },
  { key: "dismissed", labelBn: "বাতিল", labelEn: "Dismissed" },
] as const;

export type TriageStatus = (typeof TRIAGE_STATUSES)[number]["key"];

export const RISK_CATEGORIES = [
  { key: "slur_dehumanizing", labelBn: "অমানবিক/বিদ্বেষমূলক ভাষা", labelEn: "Dehumanizing / Slur Cue" },
  { key: "casualty_claim", labelBn: "অযাচাইকৃত হতাহতের দাবি", labelEn: "Unverified Casualty Claim" },
  { key: "fake_quote", labelBn: "ভুয়া উদ্ধৃতি সংকেত", labelEn: "Fake Quote Cue" },
  { key: "recurring_trope", labelBn: "পুনরাবৃত্ত প্রোপাগান্ডা", labelEn: "Recurring Disinfo Trope" },
  { key: "impersonation", labelBn: "গণমাধ্যম নকল / ছদ্মবেশ", labelEn: "Impersonation Cue" },
  { key: "district_cue", labelBn: "জেলা / অঞ্চল নির্দেশক", labelEn: "District / Region Cue" },
] as const;

export function getDistrictLabel(key: string, locale: Locale): string {
  const found = DISTRICTS.find((d) => d.key === key);
  return found ? (locale === "bn" ? found.labelBn : found.labelEn) : key;
}

export function getPlatformLabel(key: string, locale: Locale): string {
  const found = PLATFORMS.find((p) => p.key === key);
  return found ? (locale === "bn" ? found.labelBn : found.labelEn) : key;
}

export function getMediaTypeLabel(key: string, locale: Locale): string {
  const found = MEDIA_TYPES.find((m) => m.key === key);
  return found ? (locale === "bn" ? found.labelBn : found.labelEn) : key;
}

export function getTopicLabel(key: string, locale: Locale): string {
  const found = TOPIC_FILTERS.find((t) => t.key === key);
  return found ? (locale === "bn" ? found.labelBn : found.labelEn) : key;
}

export function getTriageStatusLabel(key: string, locale: Locale): string {
  const found = TRIAGE_STATUSES.find((s) => s.key === key);
  return found ? (locale === "bn" ? found.labelBn : found.labelEn) : key;
}

export function getVerdictMeta(key: string): VerdictMeta {
  return VERDICTS[key as VerdictKey] ?? VERDICTS.DISPUTED_UNVERIFIED;
}
