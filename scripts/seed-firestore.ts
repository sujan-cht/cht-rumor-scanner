import { getAdminDb } from "../src/lib/firebase-admin";
import { normalizeText } from "../src/lib/text-similarity";

const DEFAULT_FEEDS = [
  {
    id: "feed-gn-cht-bn",
    name: "Google News RSS — পার্বত্য চট্টগ্রাম (BN)",
    feedType: "rss",
    url: "https://news.google.com/rss/search?q=%E0%A6%AA%E0%A6%BE%E0%A6%B0%E0%A7%8D%E0%A6%AC%E0%A6%A4%E0%A7%8D%E0%A6%AF+%E0%A6%9A%E0%A6%9F%E0%A7%8D%E0%A6%9F%E0%A6%97%E0%A7%8D%E0%A6%B0%E0%A6%BE%E0%A6%AE+OR+%E0%A6%B0%E0%A6%BE%E0%A6%99%E0%A7%8D%E0%A6%97%E0%A6%BE%E0%A6%AE%E0%A6%BE%E0%A6%9F%E0%A6%BF+OR+%E0%A6%96%E0%A6%BE%E0%A6%97%E0%A6%A1%E0%A6%BC%E0%A6%BE%E0%A6%9B%E0%A6%A1%E0%A6%BC%E0%A6%BF+OR+%E0%A6%AC%E0%A6%BE%E0%A6%A8%E0%A7%8D%E0%A6%A6%E0%A6%B0%E0%A6%AC%E0%A6%BE%E0%A6%A8&hl=bn&gl=BD&ceid=BD:bn",
    language: "bn",
    districtFocus: "all_cht",
    isActive: true,
  },
  {
    id: "feed-gn-cht-hate-bn",
    name: "Google News RSS — আদিবাসী / জুম্ম / পাহাড়ি গুজব ও বিদ্বেষ (BN)",
    feedType: "rss",
    url: "https://news.google.com/rss/search?q=(%E0%A6%86%E0%A6%A6%E0%A6%BF%E0%A6%AC%E0%A6%BE%E0%A6%B8%E0%A7%80+OR+%E0%A6%AA%E0%A6%BE%E0%A6%B9%E0%A6%BE%E0%A6%A1%E0%A6%BC%E0%A6%BF+OR+%E0%A6%9C%E0%A7%81%E0%A6%AE%E0%A7%8D%E0%A6%AE)+(%E0%A6%97%E0%A7%81%E0%A6%9C%E0%A6%AC+OR+%E0%A6%AD%E0%A7%81%E0%A6%AF%E0%A6%BC%E0%A6%BE+OR+%E0%A6%B8%E0%A6%82%E0%A6%98%E0%A6%B0%E0%A7%8D%E0%A6%B7+OR+%E0%A6%AC%E0%A6%BF%E0%A6%A6%E0%A7%8D%E0%A6%AC%E0%A7%87%E0%A6%B7+OR+%E0%A6%85%E0%A6%AA%E0%A6%AA%E0%A7%8D%E0%A6%B0%E0%A6%9A%E0%A6%BE%E0%A6%B0)&hl=bn&gl=BD&ceid=BD:bn",
    language: "bn",
    districtFocus: "all_cht",
    isActive: true,
  },
  {
    id: "feed-gn-cht-en",
    name: "Google News RSS — Chittagong Hill Tracts (EN)",
    feedType: "rss",
    url: "https://news.google.com/rss/search?q=%22Chittagong+Hill+Tracts%22+OR+Rangamati+OR+Khagrachhari+OR+Bandarban&hl=en-US&gl=US&ceid=US:en",
    language: "en",
    districtFocus: "all_cht",
    isActive: true,
  },
  {
    id: "feed-gn-rumorscanner",
    name: "Rumor Scanner Bangladesh (via Google News RSS)",
    feedType: "rss",
    url: "https://news.google.com/rss/search?q=site:rumorscanner.com&hl=bn&gl=BD&ceid=BD:bn",
    language: "bn",
    districtFocus: "national",
    isActive: true,
  },
  {
    id: "feed-factwatch",
    name: "Fact-Watch Bangladesh",
    feedType: "rss",
    url: "https://www.fact-watch.org/feed/",
    language: "mixed",
    districtFocus: "national",
    isActive: true,
  },
  {
    id: "feed-dismislab",
    name: "Dismislab",
    feedType: "rss",
    url: "https://dismislab.com/feed/",
    language: "mixed",
    districtFocus: "national",
    isActive: true,
  },
  {
    id: "feed-gn-indigenous",
    name: "Google News RSS — Indigenous CHT / KNF / UPDF / JSS",
    feedType: "rss",
    url: "https://news.google.com/rss/search?q=(%22KNF%22+OR+%22UPDF%22+OR+%22PCJSS%22+OR+%22CHT%22+OR+%22Jumma%22)+Bangladesh&hl=en-US&gl=US&ceid=US:en",
    language: "en",
    districtFocus: "all_cht",
    isActive: true,
  },
  {
    id: "feed-gdelt-cht",
    name: "GDELT Doc 2.0 — CHT Monitor",
    feedType: "gdelt",
    url: "https://api.gdeltproject.org/api/v2/doc/doc?query=(Rangamati%20OR%20Khagrachhari%20OR%20Bandarban%20OR%20%22Chittagong%20Hill%20Tracts%22)&mode=ArtList&maxrecords=20&format=json",
    language: "mixed",
    districtFocus: "all_cht",
    isActive: true,
  },
];

// Aligned strictly with RISK_CATEGORIES in src/lib/constants.ts and includes normalizedTerm!
const DEFAULT_KEYWORDS = [
  { id: "kw-1", term: "নিহত", category: "casualty_claim", severity: "medium", language: "bn" },
  { id: "kw-2", term: "killed", category: "casualty_claim", severity: "medium", language: "en" },
  { id: "kw-3", term: "গুজব", category: "fake_quote", severity: "low", language: "bn" },
  { id: "kw-4", term: "ভুয়া", category: "fake_quote", severity: "low", language: "bn" },
  { id: "kw-5", term: "ফটোকার্ড", category: "fake_quote", severity: "medium", language: "bn" },
  { id: "kw-6", term: "ভাইরাল", category: "urgency_viral_chain", severity: "low", language: "bn" },
  { id: "kw-7", term: "আতঙ্ক", category: "recurring_trope", severity: "medium", language: "bn" },
  { id: "kw-8", term: "অবরোধ", category: "casualty_claim", severity: "medium", language: "bn" },
  { id: "kw-9", term: "সংঘর্ষ", category: "casualty_claim", severity: "medium", language: "bn" },
  { id: "kw-10", term: "clashes", category: "casualty_claim", severity: "medium", language: "en" },
  { id: "kw-11", term: "attack", category: "casualty_claim", severity: "medium", language: "en" },
  { id: "kw-12", term: "বিদেশি ষড়যন্ত্র", category: "recurring_trope", severity: "high", language: "bn" },
  { id: "kw-13", term: "বিচ্ছিন্নতাবাদী", category: "slur_dehumanizing", severity: "high", language: "bn" },
  { id: "kw-14", term: "জঙ্গি", category: "slur_dehumanizing", severity: "high", language: "bn" },
  { id: "kw-15", term: "fake news card", category: "fake_quote", severity: "medium", language: "en" },
  { id: "kw-16", term: "দেশদ্রোহী", category: "slur_dehumanizing", severity: "high", language: "bn" },
  { id: "kw-17", term: "পাহাড় ছাড়ো", category: "incitement_violence", severity: "high", language: "bn" },
  { id: "kw-18", term: "বয়কট কর", category: "incitement_violence", severity: "high", language: "bn" },
  { id: "kw-19", term: "খ্রিস্টান রাষ্ট্র", category: "recurring_trope", severity: "high", language: "bn" },
  { id: "kw-20", term: "স্বাধীন জুম্মল্যান্ড", category: "recurring_trope", severity: "high", language: "bn" },
  { id: "kw-21", term: "ডিলিট হওয়ার আগে শেয়ার", category: "urgency_viral_chain", severity: "medium", language: "bn" },
  { id: "kw-22", term: "separatist plot", category: "recurring_trope", severity: "high", language: "en" },
  { id: "kw-23", term: "go back to myanmar", category: "slur_dehumanizing", severity: "high", language: "en" },
  { id: "kw-24", term: "বাসার ঠিকানা", category: "malinformation_doxxing", severity: "high", language: "bn" },
  { id: "kw-25", term: "ফোন নম্বর ফাঁস", category: "malinformation_doxxing", severity: "high", language: "bn" },
  { id: "kw-26", term: "জরুরি বিজ্ঞপ্তি", category: "impersonation", severity: "medium", language: "bn" },
  { id: "kw-27", term: "মিয়ানমারের ভিডিও", category: "recycled_media_cue", severity: "medium", language: "bn" },
];

async function main() {
  const db = getAdminDb();
  const now = new Date().toISOString();

  for (const feed of DEFAULT_FEEDS) {
    await db
      .collection("feed_sources")
      .doc(feed.id)
      .set(
        {
          ...feed,
          lastScannedAt: null,
          lastStatus: null,
          createdAt: now,
        },
        { merge: true }
      );
  }
  console.log(`Ensured ${DEFAULT_FEEDS.length} default feed_sources in Firestore.`);

  for (const kw of DEFAULT_KEYWORDS) {
    await db
      .collection("risk_keywords")
      .doc(kw.id)
      .set(
        {
          ...kw,
          normalizedTerm: normalizeText(kw.term),
          isActive: true,
          note: "Seeded CHT handbook risk-signal cue (review only).",
          createdAt: now,
        },
        { merge: true }
      );
  }
  console.log(`Ensured ${DEFAULT_KEYWORDS.length} default risk_keywords (with normalizedTerm) in Firestore.`);
  console.log("Firestore seeding complete (existing editorial docs preserved via merge).");
}

main().catch((err) => {
  console.error("Seed error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
