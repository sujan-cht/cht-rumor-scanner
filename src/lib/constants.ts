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
  { key: "incitement_violence", labelBn: "সহিংসতা / বর্জনের উস্কানি", labelEn: "Incitement / Hostility Cue" },
  { key: "casualty_claim", labelBn: "অযাচাইকৃত হতাহতের দাবি", labelEn: "Unverified Casualty Claim" },
  { key: "fake_quote", labelBn: "ভুয়া উদ্ধৃতি সংকেত", labelEn: "Fake Quote Cue" },
  { key: "recurring_trope", labelBn: "পুনরাবৃত্ত প্রোপাগান্ডা", labelEn: "Recurring Disinfo Trope" },
  { key: "impersonation", labelBn: "গণমাধ্যম নকল / ছদ্মবেশ", labelEn: "Impersonation Cue" },
  { key: "malinformation_doxxing", labelBn: "ডক্সিং / ম্যালইনফরমেশন", labelEn: "Malinfo / Doxxing Risk" },
  { key: "urgency_viral_chain", labelBn: "ভাইরাল চেইন / জরুরি চাপ", labelEn: "Urgency / Viral Chain" },
  { key: "recycled_media_cue", labelBn: "পুরোনো / বিদেশি ক্লিপ সংকেত", labelEn: "Recycled / Foreign Clip Cue" },
  { key: "district_cue", labelBn: "জেলা / অঞ্চল নির্দেশক", labelEn: "District / Region Cue" },
] as const;

export const DISORDER_TYPES = [
  {
    key: "misinformation",
    labelBn: "মিসইনফরমেশন (অনিচ্ছাকৃত ভুল তথ্য)",
    labelEn: "Misinformation",
    descBn: "ভুল তথ্য, কিন্তু শেয়ারকারী ইচ্ছাকৃতভাবে ক্ষতি করতে চাননি। যেমন: না বুঝে পুরোনো ছবি ফরওয়ার্ড করা।",
    descEn: "False or misleading information shared without malicious intent (e.g., forwarding an old clip in good faith).",
    badgeClass: "bg-amber-700/15 text-amber-900 border-amber-700/30 dark:text-amber-200",
  },
  {
    key: "disinformation",
    labelBn: "ডিসইনফরমেশন (উদ্দেশ্যমূলক অপপ্রচার)",
    labelEn: "Disinformation",
    descBn: "ইচ্ছাকৃতভাবে বিভ্রান্ত বা ক্ষতি করার জন্য তৈরি ও প্রচারিত মিথ্যা তথ্য। যেমন: ভুয়া ফটোকার্ড বা নকল প্রজ্ঞাপন।",
    descEn: "Fabricated or manipulated content deliberately created and spread to deceive or cause harm.",
    badgeClass: "bg-red-700/15 text-red-900 border-red-700/30 dark:text-red-200",
  },
  {
    key: "malinformation",
    labelBn: "ম্যালইনফরমেশন (সত্য তথ্যের ক্ষতিকর অপব্যবহার)",
    labelEn: "Malinformation",
    descBn: "আংশিক বা সম্পূর্ণ সত্য/ব্যক্তিগত তথ্যকে ঘৃণা, হয়রানি বা সহিংসতা ছড়ানোর উদ্দেশ্যে ব্যবহার করা। যেমন: ডক্সিং বা ব্যক্তিগত নম্বর ফাঁস।",
    descEn: "Genuine or private information weaponized to inflict harm, harass, dox, or inflame communal tensions.",
    badgeClass: "bg-rose-800/15 text-rose-900 border-rose-800/30 dark:text-rose-200",
  },
  {
    key: "hate_speech",
    labelBn: "বিদ্বেষমূলক বক্তব্য ও উস্কানি",
    labelEn: "Hate Speech / Incitement",
    descBn: "পার্বত্য চট্টগ্রামের আদিবাসী, জুম্ম বা পাহাড়ি জনগোষ্ঠীর প্রতি অমানবিক ভাষা, গালিগালাজ বা সহিংসতার উস্কানি।",
    descEn: "Dehumanizing rhetoric, slurs, scapegoating, or incitement targeting indigenous/Jumma/Pahari communities.",
    badgeClass: "bg-red-800 text-white border-red-900",
  },
  {
    key: "propaganda",
    labelBn: "সমন্বিত প্রোপাগান্ডা / ষড়যন্ত্রতত্ত্ব",
    labelEn: "Propaganda / Conspiracy",
    descBn: "জনমত প্রভাবিত বা একটি সমগ্র জনগোষ্ঠীকে লক্ষ্যবস্তু করতে পুনরাবৃত্ত ষড়যন্ত্রমূলক বা বিচ্ছিন্নতাবাদী লেবেলিং।",
    descEn: "Coordinated or repetitive framing using conspiracies or sweeping labels to manipulate public opinion.",
    badgeClass: "bg-orange-700/15 text-orange-900 border-orange-700/30 dark:text-orange-200",
  },
] as const;

export const FIRST_DRAFT_7_TYPES = [
  {
    key: "satire_parody",
    labelBn: "১. ব্যঙ্গ বা প্যারোডি (Satire/Parody)",
    labelEn: "1. Satire or Parody",
    harmLevel: "low",
    descBn: "ক্ষতির উদ্দেশ্য নেই, কিন্তু প্রেক্ষাপট ছাড়া শেয়ার হলে মানুষকে বিভ্রান্ত করতে পারে।",
    descEn: "No intention to cause harm, but has the potential to fool readers when stripped of context.",
  },
  {
    key: "false_connection",
    labelBn: "২. ভ্রান্ত সংযোগ (False Connection)",
    labelEn: "2. False Connection",
    harmLevel: "medium",
    descBn: "শিরোনাম, ছবি বা ক্যাপশন মূল প্রতিবেদনের তথ্যের সাথে মেলে না (ক্লিকবেইট)।",
    descEn: "Headlines, visuals, or captions do not support the actual body content.",
  },
  {
    key: "misleading_content",
    labelBn: "৩. বিভ্রান্তিকর উপস্থাপনা (Misleading Content)",
    labelEn: "3. Misleading Content",
    harmLevel: "medium",
    descBn: "একই তথ্যকে একপাক্ষিকভাবে বা অসম্পূর্ণভাবে উপস্থাপন করে কাউকে/কোনো গোষ্ঠীকে দায়ী করা।",
    descEn: "Misleading framing or omission of key facts to slant an issue or group.",
  },
  {
    key: "false_context",
    labelBn: "৪. ভিন্ন প্রেক্ষাপট (False Context)",
    labelEn: "4. False Context",
    harmLevel: "high",
    descBn: "আসল ছবি/ভিডিও কিন্তু পুরোনো সময়ের বা অন্য দেশ/অঞ্চলের ঘটনাকে বর্তমান পার্বত্য চট্টগ্রামের বলে প্রচার।",
    descEn: "Genuine media shared with false date, location, or event context (e.g., recycled foreign clips).",
  },
  {
    key: "imposter_content",
    labelBn: "৫. ছদ্মবেশী / নকল উৎস (Imposter Content)",
    labelEn: "5. Imposter Content",
    harmLevel: "high",
    descBn: "পরিচিত সংবাদমাধ্যম বা সরকারি সংস্থার লোগো, ফটোকার্ড বা ডোমেইন নকল করে ভুয়া বার্তা ছড়ানো।",
    descEn: "Genuine news outlets, logos, or official agencies are impersonated with fake cards or domains.",
  },
  {
    key: "manipulated_content",
    labelBn: "৬. সম্পাদিত মিডিয়া (Manipulated Content)",
    labelEn: "6. Manipulated Content",
    harmLevel: "high",
    descBn: "প্রকৃত ছবি, অডিও বা ভিডিও ফটোশপ, ক্রপ বা AI দিয়ে পরিবর্তন করে বিভ্রান্তি তৈরি করা।",
    descEn: "Authentic imagery, audio, or video altered digitally or with AI to deceive.",
  },
  {
    key: "fabricated_content",
    labelBn: "৭. সম্পূর্ণ বানোয়াট (Fabricated Content)",
    labelEn: "7. Fabricated Content",
    harmLevel: "critical",
    descBn: "শতভাগ মিথ্যা ও উদ্দেশ্যমূলকভাবে নির্মিত কন্টেন্ট যা সরাসরি ক্ষতি বা সংঘাত সৃষ্টির জন্য ছড়ানো হয়।",
    descEn: "New content that is 100% false, engineered specifically to deceive and cause harm.",
  },
] as const;

export const MANIPULATION_TACTICS = [
  {
    key: "dehumanization",
    labelBn: "অমানবিকীকরণ ও বিদ্বেষ",
    labelEn: "Dehumanization & Hate",
    prebunkBn: "কোনো নির্দিষ্ট জাতিগোষ্ঠী বা সমগ্র পাহাড়ি/আদিবাসী সম্প্রদায়কে সাধারণীকরণ বা অমানবিক শব্দে আক্রমণ করলে সতর্ক হোন।",
    prebunkEn: "Watch for sweeping generalizations or dehumanizing labels attacking an entire ethnic community.",
  },
  {
    key: "emotional_incitement",
    labelBn: "আবেগী ও সহিংস উস্কানি",
    labelEn: "Emotional Incitement",
    prebunkBn: "ভয়, ক্রোধ বা প্রতিশোধ জাগিয়ে দ্রুত প্রতিক্রিয়া আদায়ের চেষ্টা ডিসইনফরমেশনের অন্যতম প্রধান কৌশল।",
    prebunkEn: "Posts designed to trigger instant rage, fear, or retaliation deliberately short-circuit critical thinking.",
  },
  {
    key: "urgency_chain",
    labelBn: "জরুরি শেয়ারের চাপ (ভাইরাল চেইন)",
    labelEn: "Urgency / Viral Pressure",
    prebunkBn: "‘ডিলিট হওয়ার আগে শেয়ার করুন’ বা ‘সবাইকে জানান’ লেখা থাকলে থামুন — বিশ্বাসযোগ্য খবর এভাবে চাপ দেয় না।",
    prebunkEn: "Prompts like 'Share before it gets deleted' are red flags — credible journalism never demands blind forwarding.",
  },
  {
    key: "conspiracy_framing",
    labelBn: "ষড়যন্ত্রতত্ত্ব ও দোষারোপ",
    labelEn: "Conspiracy Framing",
    prebunkBn: "জটিল ঘটনার পেছনে প্রমাণহীন ‘বিদেশি ষড়যন্ত্র’ বা একক শত্রুর গল্প সাজানো হলে প্রাথমিক নথি খুঁজুন।",
    prebunkEn: "Complex incidents blamed entirely on shadowy plots without documentary evidence warrant lateral reading.",
  },
  {
    key: "unsourced_casualty",
    labelBn: "সূত্রহীন হতাহতের আতঙ্ক",
    labelEn: "Unsourced Casualty Claims",
    prebunkBn: "বড় হতাহতের সংখ্যা বললেও যদি প্রত্যক্ষদর্শী, হাসপাতাল বা একাধিক বিশ্বস্ত গণমাধ্যমের নাম না থাকে তবে তা অযাচাইকৃত।",
    prebunkEn: "High casualty numbers without hospital, official, or corroborated field reporting must remain unverified.",
  },
  {
    key: "false_attribution",
    labelBn: "ভুয়া উদ্ধৃতি / ফটোকার্ড",
    labelEn: "Fake Quotes / Photocards",
    prebunkBn: "ফটোকার্ড দেখেই বিশ্বাস না করে সংশ্লিষ্ট মাধ্যমের ভেরিফায়েড ওয়েবসাইট ও ফেসবুক পেজে শিরোনাম মিলিয়ে নিন।",
    prebunkEn: "Never trust a screenshot card alone — verify the exact headline on the outlet's official domain.",
  },
  {
    key: "impersonation",
    labelBn: "ছদ্মবেশী ডোমেইন বা প্রজ্ঞাপন",
    labelEn: "Source Impersonation",
    prebunkBn: "সন্দেহজনক ক্লোন ডোমেইন (যেমন .xyz, বানান ভুল) বা নকল সরকারি স্মারক নম্বর RDAP ও সরকারি গেজেটে যাচাই করুন।",
    prebunkEn: "Check domain spelling, RDAP creation age, and official gazette portals for impersonated notices.",
  },
  {
    key: "recycled_media",
    labelBn: "পুরোনো বা বিদেশি মিডিয়া পুনর্ব্যবহার",
    labelEn: "Recycled Out-of-Context Media",
    prebunkBn: "সীমান্তবর্তী অন্য দেশের (মিয়ানমার, ভারত, থাইল্যান্ড) পুরোনো ক্লিপ প্রায়ই স্থানীয় বলে ছড়ানো হয় — কিফ্রেম সার্চ করুন।",
    prebunkEn: "Old clips from Myanmar, Thailand, or Northeast India frequently resurface as local incidents — reverse-search keyframes.",
  },
  {
    key: "doxxing_malinfo",
    labelBn: "ব্যক্তিগত তথ্য ফাঁস (ম্যালইনফরমেশন)",
    labelEn: "Doxxing / Malinformation",
    prebunkBn: "সাধারণ নাগরিকের ফোন নম্বর, ঠিকানা বা ব্যক্তিগত ছবি ছড়ানো ক্ষতিকর — আর্কাইভে সবসময় লাল/ব্লার দিয়ে ঢেকে রাখুন।",
    prebunkEn: "Publishing private phone numbers, addresses, or unredacted faces enables real-world harm — redact first.",
  },
] as const;

export const ALERT_LEVELS = {
  critical: {
    labelBn: "জরুরি সতর্কতা",
    labelEn: "Critical",
    badgeClass: "bg-red-800 text-white border-red-900",
  },
  high: {
    labelBn: "উচ্চ ঝুঁকি",
    labelEn: "High",
    badgeClass: "bg-orange-700 text-white border-orange-800",
  },
  medium: {
    labelBn: "মাঝারি ঝুঁকি",
    labelEn: "Medium",
    badgeClass: "bg-amber-600 text-white border-amber-700",
  },
  low: {
    labelBn: "কম ঝুঁকি",
    labelEn: "Low",
    badgeClass: "bg-sky-700 text-white border-sky-800",
  },
  none: {
    labelBn: "স্বাভাবিক / তথ্যমূলক",
    labelEn: "Normal",
    badgeClass: "bg-slate-600 text-white border-slate-700",
  },
} as const;

export const HANDBOOK_LIBRARY = [
  {
    id: "mrdi-handbook",
    titleBn: "ফ্যাক্ট চেকিং ও ভেরিফিকেশন হ্যান্ডবুক (MRDI)",
    titleEn: "MRDI Fact-Checking & Verification Handbook (Bangla)",
    author: "Tarik Hasan / MRDI Bangladesh (86 pp.)",
    url: "https://mrdibd.org",
    summaryBn: "বাংলা ভাষায় মিসইনফরমেশন, ডিসইনফরমেশন, ম্যালইনফরমেশন ও প্রোপাগান্ডার পার্থক্য, ছবি/ভিডিও/ডোমেইন যাচাই ও সাংবাদিকতার নৈতিকতা।",
    summaryEn: "Bangla guide on mis-/dis-/malinformation, propaganda, image/video/domain checks, multi-source triangulation, and ethics.",
  },
  {
    id: "mrdi-jachai",
    titleBn: "যাচাই ফ্যাক্ট চেকিং (সংক্ষিপ্ত গাইড)",
    titleEn: "MRDI Jachai Fact-Checking Quick Note",
    author: "MRDI Bangladesh (12 pp.)",
    url: "https://mrdibd.org",
    summaryBn: "ভুল তথ্য থেকে সৃষ্ট ভয়, আতঙ্ক ও সংঘাত প্রতিরোধে দ্রুত যাচাই কৌশল ও চেকলিস্ট।",
    summaryEn: "Concise checklist for preventing panic, rumors, and social conflict through rapid source verification.",
  },
  {
    id: "verification-handbook",
    titleBn: "Verification Handbook (Craig Silverman)",
    titleEn: "Verification Handbook for Digital Content & Emergencies",
    author: "European Journalism Centre / Craig Silverman",
    url: "https://verificationhandbook.com/downloads/verification.handbook.pdf",
    summaryBn: "UGC যাচাইয়ের ৪টি মূল স্তম্ভ: (১) Provenance/মূল উৎস, (২) Source/আপলোডকারী, (৩) Date/সময়কাল ও (৪) Location/স্থান।",
    summaryEn: "Defines the 4 core pillars of UGC verification: Provenance, Source, Date, and Location — plus human rights video archiving.",
  },
  {
    id: "first-draft",
    titleBn: "Understanding Information Disorder (First Draft)",
    titleEn: "First Draft: Information Disorder & 7 Types Matrix",
    author: "Claire Wardle & Hossein Derakhshan",
    url: "https://shorensteincenter.org/resource/information-disorder-framework-for-research-and-policymaking/",
    summaryBn: "তথ্যবিকৃতির ৩ ধরন (Mis/Dis/Mal), ৭টি প্রকারভেদ, ৩ উপাদান (Agent, Message, Interpreter) ও ৩ ধাপ (Creation, Production, Distribution)।",
    summaryEn: "Establishes Mis/Dis/Malinformation, 7 types of mis-/disinfo, 3 elements (Agent/Message/Interpreter), and 3 phases.",
  },
  {
    id: "factcheck-bg",
    titleBn: "Factcheck.bg & Poynter Fact-Checking Guide",
    titleEn: "Factcheck.bg / Poynter Verification & Trust Elements Guide",
    author: "AEJ Bulgaria / Poynter Institute",
    url: "https://factcheck.bg/wp-content/uploads/2023/06/POYNTER-Fact-checking-Guide.pdf",
    summaryBn: "‘Nutrition Label for Journalism’ (স্বচ্ছতার উপাদান), Illusory Truth Effect, প্রিবাংকিং ও পাঠকদের মিডিয়া লিটারেসি বাড়ানোর কৌশল।",
    summaryEn: "Covers Trust Elements, Illusory Truth Effect, inoculation/prebunking, and empowering audiences with transparent sourcing.",
  },
  {
    id: "ibercheck-2026",
    titleBn: "IberCHECK Fact-Checking Teaching Guide (2026)",
    titleEn: "IberCHECK Fact-Checking Teaching Guide (Media & Trainers)",
    author: "IberCHECK / Newtral / Prova dos Factos (2026)",
    url: "https://ibercheck.network/docs/ibercheck-fact-checking-teaching-guide-trainers-media.pdf",
    summaryBn: "বিদ্বেষমূলক বক্তব্য ও সমন্বিত প্রোপাগান্ডা ছড়ানো ছাড়াই যাচাই প্রতিবেদন প্রকাশ (Publishing without amplifying) ও ৬ ধাপের আধুনিক ওয়ার্কফ্লো।",
    summaryEn: "Modern 6-stage workflow, OSINT practices, coordinated manipulation (FIMI), and publishing debunks without amplifying hate speech.",
  },
  {
    id: "debunking-handbook",
    titleBn: "The Debunking Handbook 2020 (Truth Sandwich)",
    titleEn: "The Debunking Handbook 2020 — Truth Sandwich & Inoculation",
    author: "Stephan Lewandowsky et al.",
    url: "https://sks.to/db2020",
    summaryBn: "গুজবকে শক্তিশালী না করে খণ্ডন করার প্রমাণভিত্তিক কাঠামো: প্রথমে সত্য → এরপর মিথ ও কৌশল শনাক্ত → শেষে আবার সত্য ও প্রমাণ।",
    summaryEn: "Evidence-based debunk structure: lead with the fact, expose the myth once + fallacy used, and reinforce the fact again.",
  },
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

export function getDisorderMeta(key: string) {
  return DISORDER_TYPES.find((d) => d.key === key) ?? null;
}

export function getTacticMeta(key: string) {
  return MANIPULATION_TACTICS.find((t) => t.key === key) ?? null;
}

export function getAlertLevelMeta(key: string) {
  return ALERT_LEVELS[key as keyof typeof ALERT_LEVELS] ?? ALERT_LEVELS.none;
}

