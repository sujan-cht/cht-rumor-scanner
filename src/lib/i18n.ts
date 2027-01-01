import type { Locale } from "./constants";

export const SITE_NAME_BN = "সিএইচটি ফ্যাক্ট চেকার";
export const SITE_NAME_EN = "CHT Fact Checker";
export const SITE_TAGLINE_BN =
  "পার্বত্য চট্টগ্রামের আদিবাসী, জুম্ম ও পাহাড়ি জনগোষ্ঠী-কেন্দ্রিক অপতথ্য যাচাই ও সম্পাদকীয় ফ্যাক্ট-চেকিং হাব";
export const SITE_TAGLINE_EN =
  "Editorial fact-checking hub and multi-source rumor aggregator countering misinformation targeting the Chittagong Hill Tracts";

export const UI_STRINGS = {
  nav: {
    home: { bn: "হোম", en: "Home" },
    factChecks: { bn: "ফ্যাক্ট-চেক", en: "Fact-Checks" },
    factFiles: { bn: "ফ্যাক্ট ফাইল", en: "Fact Files" },
    scannerLab: { bn: "স্ক্যানার ল্যাব", en: "Scanner Lab" },
    iUnit: { bn: "আই-ইউনিট", en: "i-Unit" },
    analytics: { bn: "পরিসংখ্যান", en: "Analytics" },
    archive: { bn: "আর্কাইভ", en: "Archive" },
    diy: { bn: "ডিআইওয়াই গাইড", en: "DIY Fact Check" },
    submitTip: { bn: "তথ্য দিন", en: "Submit a Tip" },
    admin: { bn: "অ্যাডমিন", en: "Admin" },
    searchPlaceholder: {
      bn: "দাবি, জেলা বা কিওয়ার্ড খুঁজুন...",
      en: "Search claims, districts, or keywords...",
    },
    skipToMain: {
      bn: "মূল অংশে যান",
      en: "Skip to main content",
    },
  },
  home: {
    trendingLabel: { bn: "এই মুহূর্তে আলোচিত", en: "Trending Now" },
    heroKicker: { bn: "প্রধান যাচাই প্রতিবেদন", en: "Lead Fact-Check" },
    latestFactChecks: { bn: "সর্বশেষ ফ্যাক্ট-চেক", en: "Latest Fact-Checks" },
    featuredFactFiles: { bn: "চলমান ফ্যাক্ট ফাইল", en: "Living Fact Files" },
    featuredFactFilesSub: {
      bn: "একটি বড় ঘটনার সাথে যুক্ত একাধিক দাবির ক্রমাগত হালনাগাদ ডসিয়ার",
      en: "Rolling multi-entry dossiers tracking evolving claims around a single incident",
    },
    exploreTopics: { bn: "জেলা ও বিষয়ভিত্তিক ফিল্টার", en: "District & Topic Filters" },
    statsSnapshot: { bn: "পরিসংখ্যানের ঝলক", en: "Statistics Snapshot" },
    viewFullAnalytics: { bn: "বিস্তারিত পরিসংখ্যান", en: "Full Analytics" },
    viewAll: { bn: "সব দেখুন", en: "View all" },
    viewAllArchive: { bn: "পূর্ণ আর্কাইভ দেখুন", en: "Browse full archive" },
    openScanner: { bn: "স্ক্যানার ল্যাব খুলুন", en: "Open Scanner Lab" },
    demoNotice: {
      bn: "সম্পাদকীয় সূত্র নোট: প্রকাশিত প্রতিবেদনগুলো রিউমর স্ক্যানার বাংলাদেশ, ডিসমিসল্যাব ও ফ্যাক্টওয়াচ বাংলাদেশের যাচাইকৃত মূল সূত্রের লিংকসহ সংকলিত; নতুন যেকোনো দাবি মানবিক যাচাইয়ের পরই প্রকাশিত হয়।",
      en: "Editorial note: Published reports summarize verified findings with attribution links to Rumor Scanner Bangladesh, Dismislab, and Fact-Watch. All new submissions require human editorial review before publication.",
    },
    byVerdict: { bn: "রায় অনুযায়ী", en: "By Verdict" },
    byPlatform: { bn: "প্ল্যাটফর্ম উৎস", en: "By Platform" },
    byDistrict: { bn: "জেলা ভিত্তিক", en: "By District" },
    totalChecks: { bn: "মোট ফ্যাক্ট-চেক", en: "Total Fact-Checks" },
    totalFactFiles: { bn: "ফ্যাক্ট ফাইল", en: "Fact Files" },
    totalEvidence: { bn: "আর্কাইভ প্রমাণ", en: "Archived Proofs" },
    pendingTriage: { bn: "পর্যালোচনার অপেক্ষায়", en: "In Triage Queue" },
  },
  entry: {
    firstPublished: { bn: "প্রথম প্রকাশ", en: "First Published" },
    lastUpdated: { bn: "সর্বশেষ হালনাগাদ", en: "Last Updated" },
    claimDate: { bn: "দাবির তারিখ", en: "Claim Date" },
    district: { bn: "জেলা / অঞ্চল", en: "District / Region" },
    platforms: { bn: "প্ল্যাটফর্মসমূহ", en: "Platforms" },
    mediaType: { bn: "মিডিয়ার ধরন", en: "Media Type" },
    whatIsClaimed: { bn: "যা প্রচার হচ্ছে", en: "What is Being Claimed" },
    whoIsSpreading: { bn: "যারা প্রচার করছে", en: "Who is Spreading It" },
    socialSpreaders: { bn: "সামাজিক মাধ্যম অ্যাকাউন্ট / পেজ", en: "Social Media Accounts / Pages" },
    mediaSpreaders: { bn: "সংবাদ ও অনলাইন পোর্টাল", en: "News / Online Media Outlets" },
    theFact: { bn: "ফ্যাক্ট / প্রমাণ", en: "The Fact / Evidence" },
    competingPerspectives: {
      bn: "পাল্টা বক্তব্য / জবাবের অধিকার",
      en: "Competing Perspectives / Right of Reply",
    },
    archivedProof: { bn: "আর্কাইভকৃত প্রমাণ ও স্ক্রিনশট", en: "Archived Proof & Redacted Screenshots" },
    correctionLog: { bn: "সংশোধনী লগ", en: "Correction Log" },
    downloadJsonLd: { bn: "ClaimReview JSON-LD ডাউনলোড", en: "Download ClaimReview JSON-LD" },
    demoTemplateBadge: { bn: "[ডেমো টেমপ্লেট]", en: "[DEMO TEMPLATE]" },
    redactedBadge: { bn: "ব্যক্তিগত তথ্য আবৃত", en: "Redacted" },
    changelogLabel: { bn: "সর্বশেষ পরিবর্তন লগ", en: "Latest Changelog" },
    entriesCount: { bn: "টি এন্ট্রি", en: "entries" },
    printBrief: { bn: "ভিডিও রিসার্চ ব্রিফ প্রিন্ট", en: "Print Video Research Brief" },
  },
  footer: {
    transparency: { bn: "স্বচ্ছতা ও নীতিমালা", en: "Transparency & Policies" },
    methodology: { bn: "যাচাই পদ্ধতি", en: "Methodology" },
    verdicts: { bn: "রায়ের সংজ্ঞা", en: "Verdict Definitions" },
    neutrality: { bn: "নিরপেক্ষতা নীতি", en: "Neutrality Policy" },
    corrections: { bn: "সংশোধনী নীতি", en: "Correction Policy" },
    privacy: { bn: "গোপনীয়তা ও ভিকটিম নিরাপত্তা", en: "Privacy & Victim Safety" },
    toolsDesk: { bn: "গবেষণা ও টুলস", en: "Research & Tools" },
    aboutTagline: {
      bn: "পার্বত্য চট্টগ্রামের তথ্য-পরিবেশকে গুজব, ভুয়া ফটোকার্ড ও বিদ্বেষমূলক অপপ্রচার থেকে সুরক্ষিত রাখতে প্রমাণভিত্তিক, নিরপেক্ষ ও মানবিক পর্যালোচনা-নির্ভর স্বাধীন ডিজিটাল আর্কাইভ।",
      en: "An evidence-based, human-reviewed bilingual fact-checking and digital archiving desk serving Rangamati, Khagrachhari, Bandarban, and indigenous communities of Bangladesh.",
    },
    copyright: {
      bn: "সিএইচটি রিউমার স্ক্যানার — সকল মানবিক যাচাই ও সংশোধনী উন্মুক্তভাবে নথিভুক্ত।",
      en: "CHT Rumor Scanner — Every editorial verdict and correction is transparently logged.",
    },
  },
} as const;

export function t(
  obj: { readonly bn: string; readonly en: string },
  locale: Locale
): string {
  return locale === "en" ? obj.en : obj.bn;
}

export function formatBilingualDate(
  iso: string | Date | null | undefined,
  locale: Locale
): string {
  if (!iso) return locale === "bn" ? "উল্লেখ নেই" : "Not specified";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return String(iso);
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(d);
}

export function formatBilingualDateTime(
  iso: string | Date | null | undefined,
  locale: Locale
): string {
  if (!iso) return locale === "bn" ? "উল্লেখ নেই" : "Not specified";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return String(iso);
  return (
    new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Dhaka",
    }).format(d) + (locale === "bn" ? " BST" : " BST")
  );
}
