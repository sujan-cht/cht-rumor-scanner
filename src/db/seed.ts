import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, getSqlite, schema } from "./index";
import { computeServerDHash, computeServerSha256 } from "../lib/phash-server";
import { normalizeText } from "../lib/text-similarity";

async function hashPublicImage(filename: string) {
  const fullPath = path.join(process.cwd(), "public", "images", filename);
  if (!fs.existsSync(fullPath)) {
    return {
      sha256: computeServerSha256(filename),
      phash: null as string | null,
      byteSize: 0,
      mimeType: "image/jpeg",
    };
  }
  const buf = fs.readFileSync(fullPath);
  const sha256 = computeServerSha256(buf);
  const phash = await computeServerDHash(buf);
  return {
    sha256,
    phash,
    byteSize: buf.byteLength,
    mimeType: filename.endsWith(".png") ? "image/png" : "image/jpeg",
  };
}

async function seed() {
  getSqlite();
  const now = new Date();
  const iso = (daysAgo: number) =>
    new Date(now.getTime() - daysAgo * 86_400_000).toISOString();

  console.log("Seeding CHT Rumor Scanner database with [DEMO TEMPLATE] records...");

  // 1. Bootstrap admin account (no hardcoded secret committed to git)
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "editor@chtrumorscanner.local").toLowerCase();
  const existingAdmin = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, adminEmail))
    .limit(1);

  if (existingAdmin.length === 0) {
    const rawPassword =
      process.env.SEED_ADMIN_PASSWORD ||
      crypto.randomBytes(12).toString("base64url");
    const passwordHash = await bcrypt.hash(rawPassword, 12);
    await db.insert(schema.users).values({
      id: "user-admin-bootstrap",
      email: adminEmail,
      name: process.env.SEED_ADMIN_NAME || "CHT Editorial Desk",
      role: "admin",
      passwordHash,
      createdAt: iso(30),
    });
    console.log("---------------------------------------------------------------");
    console.log(`Created bootstrap admin account: ${adminEmail}`);
    if (!process.env.SEED_ADMIN_PASSWORD) {
      console.log(`Generated one-time password: ${rawPassword}`);
      console.log("Tip: Set SEED_ADMIN_PASSWORD or run `npm run db:create-admin` to choose your own.");
    }
    console.log("---------------------------------------------------------------");
  } else {
    console.log(`Admin account already exists (${adminEmail}), skipping password reset.`);
  }

  // 2. Hash real generated editorial images in public/images/
  const imgHills = await hashPublicImage("cht-hills-editorial.jpg");
  const imgDossier = await hashPublicImage("factfile-dossier.jpg");
  const imgEla = await hashPublicImage("forensic-ela.jpg");
  const imgVideo = await hashPublicImage("video-archive.jpg");

  // 3. Seed [DEMO TEMPLATE] Fact-Checks across all verdict categories
  const demoFactChecks = [
    {
      id: "fc-demo-01",
      slug: "demo-template-fake-photocard-district-advisory",
      titleBn: "[DEMO TEMPLATE] কাল্পনিক ফটোকার্ড: জেলা প্রশাসনের নামে প্রচারিত ভুয়া জরুরি বিজ্ঞপ্তির নমুনা যাচাই",
      titleEn: "[DEMO TEMPLATE] Sample Fake Photocard: Verifying a Fabricated District Advisory Graphic",
      summaryBn:
        "এই নমুনা প্রতিবেদনটি দেখায় কীভাবে একটি কাল্পনিক সংবাদ ফটোকার্ডের ফন্ট, লোগো ও তারিখ মূল উৎসের সাথে মিলিয়ে যাচাই করা হয়। কোনো প্রকৃত ব্যক্তি বা সংস্থার বিরুদ্ধে এতে অভিযোগ নেই।",
      summaryEn:
        "This template illustrates how a fabricated news photocard is verified by checking typography, logo placement, timestamps, and official gazettes. Contains zero real-world allegations.",
      verdict: "FAKE_PHOTOCARD",
      district: "rangamati",
      mediaType: "photocard",
      topicTagsJson: JSON.stringify(["fake_photocard", "social_media", "security_official"]),
      platformsJson: JSON.stringify(["facebook", "messaging"]),
      claimDate: iso(3).slice(0, 10),
      firstPublishedAt: iso(2),
      lastUpdatedAt: iso(1),
      claimedTextBn:
        "[DEMO TEMPLATE] সামাজিক মাধ্যমে একটি কাল্পনিক ফটোকার্ড ছড়িয়ে দাবি করা হয়েছে যে একটি কাল্পনিক জেলা কর্তৃপক্ষ অনির্দিষ্টকালের জন্য পাহাড়ি সড়ক যোগাযোগ বন্ধ ঘোষণা করেছে।",
      claimedTextEn:
        "[DEMO TEMPLATE] A sample fabricated photocard circulating on mock social channels claims that a fictional district office ordered an indefinite highway closure.",
      spreadSocialJson: JSON.stringify([
        {
          name: "Demo Anonymous Page A (Placeholder)",
          platform: "facebook",
          url: "https://example.com/demo-social-post-1",
          archiveUrl: "https://web.archive.org/",
        },
        {
          name: "Demo Community Group Forward (Placeholder)",
          platform: "messaging",
          url: "",
          archiveUrl: "",
        },
      ]),
      spreadMediaJson: JSON.stringify([]),
      factEvidenceBn:
        "১. লোগো ও ফন্ট বিশ্লেষণ: সন্দেহভাজন ফটোকার্ডের শিরোনাম ফন্ট, লাইন-স্পেসিং এবং ওয়াটারমার্কের সাথে সংশ্লিষ্ট কাল্পনিক গণমাধ্যমের আসল টেমপ্লেটের অমিল পাওয়া গেছে।\n২. মূল পোর্টাল ও প্রজ্ঞাপন যাচাই: বাংলাদেশ সরকারি মুদ্রণালয় (dpp.gov.bd) ও সংশ্লিষ্ট অফিসিয়াল পেজে এ ধরনের কোনো বিজ্ঞপ্তি প্রকাশিত হয়নি।\n৩. ফরেনসিক (ELA) পরীক্ষা: শিরোনামের টেক্সট ব্লকের চারপাশে ভিন্ন JPEG কম্প্রেশন স্তর দেখা গেছে, যা পরে টেক্সট বসানোর ইঙ্গিত দেয়।\n৪. মানবিক পর্যালোচনা: এই এন্ট্রিটি শুধুমাত্র এডিটোরিয়াল কাঠামো প্রদর্শনের জন্য তৈরি [DEMO TEMPLATE]।",
      factEvidenceEn:
        "1. Template & Typography Check: The suspect graphic's headline typeface, spacing, and watermark positioning differ from the genuine outlet template.\n2. Official Gazette Lookup: No matching notice appears in official gazette records (dpp.gov.bd) or verified agency feeds.\n3. Forensic ELA Inspection: The headline text box exhibits elevated compression variance compared to the background frame, consistent with post-hoc text splicing.\n4. Human Review Note: This record is strictly an illustrative [DEMO TEMPLATE].",
      competingPerspectivesBn: "",
      competingPerspectivesEn: "",
      coverImageUrl: "/images/forensic-ela.jpg",
      authorName: "CHT Verification Desk [Demo]",
      status: "published",
      isFeatured: true,
      isTrending: true,
      isDemoTemplate: true,
      viewCount: 142,
    },
    {
      id: "fc-demo-02",
      slug: "demo-template-recycled-foreign-video-clip",
      titleBn: "[DEMO TEMPLATE] ভিন্ন প্রেক্ষাপটের ভিডিও: পুরোনো বা বিদেশি ফুটেজকে সাম্প্রতিক ঘটনা হিসেবে প্রচারের নমুনা",
      titleEn: "[DEMO TEMPLATE] Out-of-Context Clip: Template for Checking Recycled Old or Foreign Footage",
      summaryBn:
        "মিয়ানমার, থাইল্যান্ড, ভারত বা পুরোনো দুর্যোগের ক্লিপকে পার্বত্য চট্টগ্রামের সাম্প্রতিক ভিডিও বলে ছড়ানো হলে কীভাবে কিফ্রেম ও রিভার্স সার্চে তা শনাক্ত করতে হয় তার নমুনা।",
      summaryEn:
        "Demonstrates the workflow for extracting video keyframes, matching perceptual hashes, and reverse-searching clips mistakenly or falsely attributed to the Chittagong Hill Tracts.",
      verdict: "OUT_OF_CONTEXT",
      district: "khagrachhari",
      mediaType: "video",
      topicTagsJson: JSON.stringify(["recycled_foreign_clip", "social_media", "ethnic_hate_speech"]),
      platformsJson: JSON.stringify(["tiktok", "youtube", "facebook"]),
      claimDate: iso(5).slice(0, 10),
      firstPublishedAt: iso(4),
      lastUpdatedAt: iso(4),
      claimedTextBn:
        "[DEMO TEMPLATE] একটি সংক্ষিপ্ত ভিডিও ক্লিপ শেয়ার করে দাবি করা হয়েছে এটি সম্প্রতি খাগড়াছড়ির একটি বাজার এলাকায় ধারণ করা হয়েছে।",
      claimedTextEn:
        "[DEMO TEMPLATE] A sample short-form video claims to depict a recent incident in a fictional Khagrachhari market area.",
      spreadSocialJson: JSON.stringify([
        {
          name: "Demo Short-Video Channel (Placeholder)",
          platform: "tiktok",
          url: "https://example.com/demo-video-1",
          archiveUrl: "https://archive.today/",
        },
      ]),
      spreadMediaJson: JSON.stringify([
        {
          name: "Demo Unverified Blog (Placeholder)",
          url: "https://example.com/demo-blog-1",
          archiveUrl: "",
        },
      ]),
      factEvidenceBn:
        "১. কিফ্রেম বিশ্লেষণ: স্ক্যানার ল্যাবের Tab C ব্যবহার করে ভিডিওর ৩য়, ৮ম ও ১৫তম সেকেন্ড থেকে ফ্রেম সংগ্রহ করা হয়েছে।\n২. রিভার্স ইমেজ সার্চ: ফ্রেমে থাকা সাইনবোর্ডের ভাষা ও যানবাহনের নম্বর প্লেটের ধরন ভিন্ন দেশের বলে শনাক্ত হয় (নমুনা প্রক্রিয়া)।\n৩. আবহাওয়া ও ভৌগোলিক সূত্র: দৃশ্যে দেখা স্থাপনা ও মৌসুমি পরিবেশ দাবিকৃত তারিখের সাথে মেলে না।\n৪. নোট: ভিকটিম নিরাপত্তা বজায় রাখতে আসল স্ক্রিনশট প্রকাশের আগে মুখাবয়ব ব্লার করে সংরক্ষণ করা আবশ্যক।",
      factEvidenceEn:
        "1. Keyframe Extraction: Frames at 00:03, 00:08, and 00:15 were extracted client-side via Scanner Lab Tab C.\n2. Reverse Image Search: Signage scripts and vehicle plates visible in the template workflow indicate a different jurisdiction.\n3. Geolocation & Weather Check: Architecture and seasonal lighting do not align with the claimed CHT date and locality.\n4. Victim Safety: Redact faces and identifying handles in the Blur Studio before exporting archival PNGs.",
      competingPerspectivesBn: "",
      competingPerspectivesEn: "",
      coverImageUrl: "/images/video-archive.jpg",
      authorName: "CHT Video Forensics [Demo]",
      status: "published",
      isFeatured: false,
      isTrending: true,
      isDemoTemplate: true,
      viewCount: 98,
    },
    {
      id: "fc-demo-03",
      slug: "demo-template-disputed-competing-perspectives",
      titleBn: "[DEMO TEMPLATE] অযাচাইকৃত ও বিতর্কিত দাবি: পরস্পরবিরোধী বক্তব্য ও জবাবের অধিকার নথিভুক্তির নমুনা",
      titleEn: "[DEMO TEMPLATE] Disputed / Unverified Case: Documenting Competing Perspectives & Right of Reply",
      summaryBn:
        "যেসব ঘটনায় সরকারি বিবৃতি, স্থানীয় পরিষদ ও আঞ্চলিক পোর্টালের বক্তব্যে অমিল থাকে কিন্তু স্বাধীনভাবে চূড়ান্ত নিশ্চিতকরণ সম্ভব হয়নি, সেখানে নিরপেক্ষ প্রতিবেদন কাঠামো।",
      summaryEn:
        "Shows how CHT Rumor Scanner uses the DISPUTED_UNVERIFIED rating when official briefings, local councils, and regional outlets conflict without independent corroboration.",
      verdict: "DISPUTED_UNVERIFIED",
      district: "bandarban",
      mediaType: "news_article",
      topicTagsJson: JSON.stringify(["national_media", "security_official"]),
      platformsJson: JSON.stringify(["mainstream_media", "x", "facebook"]),
      claimDate: iso(7).slice(0, 10),
      firstPublishedAt: iso(6),
      lastUpdatedAt: iso(2),
      claimedTextBn:
        "[DEMO TEMPLATE] বান্দরবানের একটি কাল্পনিক সড়ক নির্মাণ প্রকল্পে ক্ষতিপূরণ বণ্টন নিয়ে ভিন্ন ভিন্ন অনলাইন পোর্টালে পরস্পরবিরোধী সংখ্যা প্রকাশিত হয়েছে।",
      claimedTextEn:
        "[DEMO TEMPLATE] Online portals published conflicting figures regarding compensation coverage for a fictional road project in Bandarban.",
      spreadSocialJson: JSON.stringify([
        {
          name: "Demo Commentary Thread (Placeholder)",
          platform: "x",
          url: "https://example.com/demo-thread-1",
          archiveUrl: "",
        },
      ]),
      spreadMediaJson: JSON.stringify([
        {
          name: "Demo National Portal A (Placeholder)",
          url: "https://example.com/demo-news-a",
          archiveUrl: "https://web.archive.org/",
        },
        {
          name: "Demo Regional Outlet B (Placeholder)",
          url: "https://example.com/demo-news-b",
          archiveUrl: "https://web.archive.org/",
        },
      ]),
      factEvidenceBn:
        "১. বর্তমান অবস্থা: স্বাধীন ও প্রাথমিক নথি (গেজেট বা নিরীক্ষিত তালিকা) এখনো জনসমক্ষে প্রকাশিত হয়নি।\n২. এআই বা স্বয়ংক্রিয় কোনো টুল দিয়ে এই দাবির রায় নির্ধারণ করা হয়নি; এটি মানব সম্পাদকের পর্যালোচনায় অযাচাইকৃত হিসেবে সংরক্ষিত আছে।\n৩. প্রাথমিক নথি পাওয়া গেলে এই প্রতিবেদনের রায় ও সংশোধনী লগ হালনাগাদ করা হবে।",
      factEvidenceEn:
        "1. Current Status: Primary public audit documents have not yet been released for independent inspection.\n2. Editorial Safeguard: No automated system assigns final verdicts. This entry remains DISPUTED_UNVERIFIED pending primary records.\n3. Update Trigger: Verdict and Correction Log will be revised once verifiable documentation is obtained.",
      competingPerspectivesBn:
        "• সরকারি/প্রকল্প সূত্রের বক্তব্য (নমুনা): প্রাথমিক তালিকা অনুযায়ী যাচাইকৃত সকল পরিবারকে প্রথম কিস্তির অর্থ প্রদানের প্রক্রিয়া চলমান রয়েছে।\n• স্থানীয় পরিষদ ও নাগরিক প্রতিনিধির বক্তব্য (নমুনা): তালিকায় বেশ কিছু প্রান্তিক পাড়ার নাম বাদ পড়েছে বলে লিখিত আপত্তি জানানো হয়েছে।\n• আঞ্চলিক সংবাদমাধ্যমের পর্যবেক্ষণ (নমুনা): উভয় পক্ষের সংখ্যার মধ্যে পার্থক্য থাকলেও পূর্ণাঙ্গ সরকারি তালিকা প্রকাশ না হওয়া পর্যন্ত তা নিষ্পত্তি সম্ভব নয়।",
      competingPerspectivesEn:
        "• Official Briefing (Placeholder): States that the first installment disbursement process is underway for all verified households on the preliminary registry.\n• Local Council / Community Representation (Placeholder): Submitted a written objection asserting several remote hamlets were omitted from the draft list.\n• Regional Media Reporting (Placeholder): Notes the discrepancy cannot be resolved until the complete verified ledger is published.",
      coverImageUrl: "/images/cht-hills-editorial.jpg",
      authorName: "CHT Policy Desk [Demo]",
      status: "published",
      isFeatured: false,
      isTrending: false,
      isDemoTemplate: true,
      viewCount: 84,
    },
    {
      id: "fc-demo-04",
      slug: "demo-template-ai-altered-landscape-photo",
      titleBn: "[DEMO TEMPLATE] এআই-সৃষ্ট ও সম্পাদিত ছবি: C2PA মেটাডেটা ও আলো-ছায়া বিশ্লেষণের নমুনা",
      titleEn: "[DEMO TEMPLATE] AI-Generated / Altered Image: C2PA Metadata & Visual Artifact Walkthrough",
      summaryBn:
        "কৃত্রিম বুদ্ধিমত্তায় তৈরি বা ফটোশপে সম্পাদিত ছবিতে exifr দিয়ে মেটাডেটা, DigitalSourceType ও ভিজ্যুয়াল অসঙ্গতি পরীক্ষা করার উদাহরণ।",
      summaryEn:
        "Template showing how client-side exifr parsing inspects EXIF/XMP/IPTC/C2PA DigitalSourceType tags alongside lighting and geometry checks.",
      verdict: "ALTERED_AI",
      district: "all_cht",
      mediaType: "image",
      topicTagsJson: JSON.stringify(["ai_manipulated", "social_media"]),
      platformsJson: JSON.stringify(["facebook", "x"]),
      claimDate: iso(9).slice(0, 10),
      firstPublishedAt: iso(8),
      lastUpdatedAt: iso(8),
      claimedTextBn:
        "[DEMO TEMPLATE] একটি দৃশ্যপটের ছবি শেয়ার করে দাবি করা হয়েছে এটি কোনো বিশেষ প্রাকৃতিক দুর্যোগের তাৎক্ষণিক ড্রোন দৃশ্য।",
      claimedTextEn:
        "[DEMO TEMPLATE] A sample landscape graphic is presented as a breaking unedited drone photograph of an environmental event.",
      spreadSocialJson: JSON.stringify([
        {
          name: "Demo Viral Aggregator (Placeholder)",
          platform: "facebook",
          url: "https://example.com/demo-ai-1",
          archiveUrl: "",
        },
      ]),
      spreadMediaJson: JSON.stringify([]),
      factEvidenceBn:
        "১. মেটাডেটা যাচাই: ব্রাউজার-ভিত্তিক EXIF/XMP/C2PA ইন্সপেক্টরে সফটওয়্যার ট্যাগ ও সিন্থেটিক ইমেজ সোর্স চিহ্ন (DigitalSourceType) পরীক্ষা করা হয়।\n২. ভিজ্যুয়াল অসঙ্গতি: পানির প্রতিফলন ও ছায়ার কোণ প্রাকৃতিক আলোর সাথে সামঞ্জস্যপূর্ণ নয়।\n৩. দ্রষ্টব্য: সোশ্যাল মিডিয়া প্ল্যাটফর্ম অনেক সময় EXIF মুছে ফেলে; তাই কেবল মেটাডেটা না থাকায় ছবিটিকে আসল বলা যায় না।",
      factEvidenceEn:
        "1. Metadata Inspection: Client-side EXIF/XMP/C2PA parsing checks Software headers and DigitalSourceType provenance flags without uploading sensitive files.\n2. Visual Consistency: Reflection geometry and shadow vectors diverge from natural daylight physics.\n3. Caveat: Social platforms strip EXIF metadata on upload, so absent metadata alone never proves authenticity.",
      competingPerspectivesBn: "",
      competingPerspectivesEn: "",
      coverImageUrl: "/images/forensic-ela.jpg",
      authorName: "CHT Image Lab [Demo]",
      status: "published",
      isFeatured: false,
      isTrending: true,
      isDemoTemplate: true,
      viewCount: 115,
    },
    {
      id: "fc-demo-05",
      slug: "demo-template-misleading-headline-framing",
      titleBn: "[DEMO TEMPLATE] বিভ্রান্তিকর শিরোনাম: মূল প্রতিবেদনের তথ্য আংশিকভাবে কেটে প্রচারের উদাহরণ",
      titleEn: "[DEMO TEMPLATE] Misleading Framing: Headline Omitting Critical Timeline & Scope",
      summaryBn:
        "কোনো পুরোনো জরিপ বা আংশিক উদ্ধৃতিকে বর্তমান সময়ের পূর্ণাঙ্গ সিদ্ধান্ত বলে শিরোনাম করা হলে MISLEADING রেটিং কীভাবে প্রয়োগ হয়।",
      summaryEn:
        "Illustrates how MISLEADING is applied when a real quote or statistic is stripped of its date, scope, or qualifying context.",
      verdict: "MISLEADING",
      district: "national",
      mediaType: "text_quote",
      topicTagsJson: JSON.stringify(["national_media", "security_official"]),
      platformsJson: JSON.stringify(["mainstream_media", "facebook"]),
      claimDate: iso(11).slice(0, 10),
      firstPublishedAt: iso(10),
      lastUpdatedAt: iso(10),
      claimedTextBn:
        "[DEMO TEMPLATE] একটি কাল্পনিক খসড়া প্রস্তাবের শিরোনামকে চূড়ান্ত আইন হিসেবে সামাজিক মাধ্যমে শেয়ার করা হয়েছে।",
      claimedTextEn:
        "[DEMO TEMPLATE] A headline describing a fictional draft proposal was shared on social media as an enacted law.",
      spreadSocialJson: JSON.stringify([]),
      spreadMediaJson: JSON.stringify([
        {
          name: "Demo Online Daily (Placeholder)",
          url: "https://example.com/demo-misleading-1",
          archiveUrl: "https://web.archive.org/",
        },
      ]),
      factEvidenceBn:
        "মূল প্রতিবেদনের তৃতীয় অনুচ্ছেদে স্পষ্ট উল্লেখ ছিল যে প্রস্তাবটি প্রাথমিক খসড়া পর্যায়ে রয়েছে, কিন্তু শিরোনাম ও শেয়ারকৃত ক্যাপশনে সেই গুরুত্বপূর্ণ তথ্য বাদ দেওয়া হয়েছে।",
      factEvidenceEn:
        "Paragraph three of the underlying draft report explicitly notes the item is an unapproved proposal, yet the headline and social caption omit that qualifier.",
      competingPerspectivesBn: "",
      competingPerspectivesEn: "",
      coverImageUrl: "/images/factfile-dossier.jpg",
      authorName: "CHT Editorial Desk [Demo]",
      status: "published",
      isFeatured: false,
      isTrending: false,
      isDemoTemplate: true,
      viewCount: 63,
    },
    {
      id: "fc-demo-06",
      slug: "demo-template-verified-true-public-schedule",
      titleBn: "[DEMO TEMPLATE] সত্য যাচাই: সরকারি ও স্থানীয় উভয় সূত্রে নিশ্চিতকৃত নমুনা জনবিজ্ঞপ্তি",
      titleEn: "[DEMO TEMPLATE] Verified True: Sample Public Notice Confirmed Across Primary Sources",
      summaryBn:
        "একাধিক স্বাধীন ও প্রাথমিক সরকারি নথির মাধ্যমে কোনো দাবি সত্য প্রমাণিত হলে কীভাবে TRUE রেটিং দিয়ে নথিভুক্ত করা হয় তার নমুনা।",
      summaryEn:
        "Demonstrates the documentation standard for assigning a TRUE verdict when corroborated by independent primary records.",
      verdict: "TRUE",
      district: "rangamati",
      mediaType: "news_article",
      topicTagsJson: JSON.stringify(["security_official", "national_media"]),
      platformsJson: JSON.stringify(["mainstream_media", "facebook"]),
      claimDate: iso(13).slice(0, 10),
      firstPublishedAt: iso(12),
      lastUpdatedAt: iso(12),
      claimedTextBn:
        "[DEMO TEMPLATE] পার্বত্য চট্টগ্রামে মাতৃভাষায় প্রাথমিক শিক্ষা সহায়ক কর্মশালার নমুনা সময়সূচি সংক্রান্ত তথ্যটি সঠিক কি না যাচাইয়ের টেমপ্লেট।",
      claimedTextEn:
        "[DEMO TEMPLATE] Template verifying a sample public announcement about a multilingual primary-education workshop schedule.",
      spreadSocialJson: JSON.stringify([]),
      spreadMediaJson: JSON.stringify([
        {
          name: "Demo Public Gazette Archive (Placeholder)",
          url: "https://example.com/demo-true-gazette",
          archiveUrl: "https://web.archive.org/",
        },
      ]),
      factEvidenceBn:
        "নমুনা প্রক্রিয়ায় একাধিক স্বাধীন সূত্র, স্বাক্ষরিত স্মারক নম্বর এবং ওয়েব আর্কাইভ স্ন্যাপশট মিলিয়ে দাবিটি সত্য (TRUE) হিসেবে চিহ্নিত করা হয়েছে।",
      factEvidenceEn:
        "Under the sample workflow, cross-checking the signed memo number, independent regional coverage, and archived webpage snapshot confirms the announcement as TRUE.",
      competingPerspectivesBn: "",
      competingPerspectivesEn: "",
      coverImageUrl: "/images/cht-hills-editorial.jpg",
      authorName: "CHT Editorial Desk [Demo]",
      status: "published",
      isFeatured: false,
      isTrending: false,
      isDemoTemplate: true,
      viewCount: 71,
    },
  ];

  for (const fc of demoFactChecks) {
    await db
      .insert(schema.factChecks)
      .values({ ...fc, createdAt: fc.firstPublishedAt, updatedAt: fc.lastUpdatedAt })
      .onConflictDoNothing({ target: schema.factChecks.slug });
  }

  // 4. Seed Corrections log entry for demo
  await db
    .insert(schema.corrections)
    .values({
      id: "corr-demo-01",
      factCheckId: "fc-demo-03",
      correctionType: "clarification",
      noteBn: "[DEMO TEMPLATE] স্থানীয় পরিষদের লিখিত বক্তব্য সংযুক্ত করে 'পাল্টা বক্তব্য' অংশটি হালনাগাদ করা হয়েছে।",
      noteEn: "[DEMO TEMPLATE] Added written local council placeholder statement to the Competing Perspectives section.",
      previousVerdict: "DISPUTED_UNVERIFIED",
      newVerdict: "DISPUTED_UNVERIFIED",
      editorName: "CHT Editorial Desk [Demo]",
      createdAt: iso(2),
    })
    .onConflictDoNothing({ target: schema.corrections.id });

  // 5. Seed Living Fact Files (Rumor Scanner style multi-entry rolling dossiers)
  const demoFactFiles = [
    {
      id: "ff-demo-01",
      slug: "demo-template-evolving-incident-dossier",
      titleBn: "[DEMO TEMPLATE] চলমান ফ্যাক্ট ফাইল: একটি বড় ঘটনার সাথে যুক্ত একাধিক গুজবের সমন্বিত যাচাই",
      titleEn: "[DEMO TEMPLATE] Living Fact File: Multi-Entry Rolling Dossier for an Evolving Event",
      subtitleBn:
        "রুমার স্ক্যানারের ফ্যাক্ট ফাইল কাঠামোর আদলে তৈরি — প্রতিটি দাবি ০১, ০২, ০৩ নম্বর দিয়ে আলাদাভাবে যাচাই ও হালনাগাদ লগসহ সংরক্ষিত।",
      subtitleEn:
        "Modeled on Rumor Scanner Bangladesh's living Fact File format — numbered claims 01, 02, 03 with mini-verdicts, anchors, and a live changelog.",
      incidentSummaryBn:
        "যখন পার্বত্য চট্টগ্রামে কোনো বড় ঘটনা বা জরুরি পরিস্থিতি তৈরি হয়, তখন সামাজিক মাধ্যমে একই সময়ে অনেক পুরোনো ছবি, ভুয়া ফটোকার্ড ও অসম্পূর্ণ ভিডিও ছড়িয়ে পড়ে। এই [DEMO TEMPLATE] ডসিয়ারটি দেখায় কীভাবে সব দাবি এক পাতায় ক্রমিক নম্বর দিয়ে হালনাগাদ রাখা হয়।",
      incidentSummaryEn:
        "During fast-moving incidents in the CHT, old photos, fake photocards, and unverified casualty rumors often surge together. This [DEMO TEMPLATE] dossier demonstrates keeping every claim consolidated on one living URL with anchor links and transparent revision timestamps.",
      district: "all_cht",
      status: "published",
      coverImageUrl: "/images/factfile-dossier.jpg",
      isFeatured: true,
      isDemoTemplate: true,
      lastChangelogNoteBn: "[DEMO TEMPLATE] এন্ট্রি ০৩ (পাল্টা বক্তব্য ও নথি যাচাই) সংযুক্ত করা হয়েছে।",
      lastChangelogNoteEn: "[DEMO TEMPLATE] Added Entry 03 covering competing perspectives and source cross-checks.",
      firstPublishedAt: iso(5),
      lastUpdatedAt: iso(1),
    },
    {
      id: "ff-demo-02",
      slug: "demo-template-fake-photocard-wave-tracker",
      titleBn: "[DEMO TEMPLATE] ফ্যাক্ট ফাইল: নকল সংবাদ ফটোকার্ড ও ইমপার্সোনেশন টেমপ্লেট ট্র্যাকার",
      titleEn: "[DEMO TEMPLATE] Fact File: Tracking Lookalike News Photocard Templates",
      subtitleBn: "বিভিন্ন পোর্টালের লোগো নকল করে তৈরি নমুনা ফটোকার্ডগুলোর তুলনামূলক বিশ্লেষণ ডসিয়ার।",
      subtitleEn: "A comparative dossier documenting fabricated graphics that mimic trusted Bengali newsroom templates.",
      incidentSummaryBn:
        "একই ডিজাইন টেমপ্লেট বা ফন্ট ব্যবহার করে একাধিক পেজ থেকে নকল ফটোকার্ড ছড়ানো হলে সেগুলো এই ফ্যাক্ট ফাইলে নথিভুক্ত করা হয় যাতে পাঠক ও সাংবাদিকরা দ্রুত পার্থক্য ধরতে পারেন।",
      incidentSummaryEn:
        "Tracks recurring visual fingerprints across counterfeit news cards so readers and journalists can quickly verify template authenticity.",
      district: "national",
      status: "published",
      coverImageUrl: "/images/forensic-ela.jpg",
      isFeatured: true,
      isDemoTemplate: true,
      lastChangelogNoteBn: "[DEMO TEMPLATE] এন্ট্রি ০২ সংযুক্ত — ELA কম্প্রেশন তুলনা গাইড।",
      lastChangelogNoteEn: "[DEMO TEMPLATE] Added Entry 02 detailing ELA compression comparison checks.",
      firstPublishedAt: iso(10),
      lastUpdatedAt: iso(3),
    },
  ];

  for (const ff of demoFactFiles) {
    await db
      .insert(schema.factFiles)
      .values({ ...ff, createdAt: ff.firstPublishedAt, updatedAt: ff.lastUpdatedAt })
      .onConflictDoNothing({ target: schema.factFiles.slug });
  }

  const demoFactFileItems = [
    {
      id: "ffi-demo-01",
      factFileId: "ff-demo-01",
      entryNumber: "01",
      anchorSlug: "claim-01-old-photo",
      titleBn: "পুরোনো দুর্যোগের ছবিকে সাম্প্রতিক দৃশ্য বলে প্রচার",
      titleEn: "Old disaster photo reframed as a current incident",
      miniVerdict: "OUT_OF_CONTEXT",
      claimedBn: "[DEMO TEMPLATE] একটি কাল্পনিক বর্ষাকালীন জলাবদ্ধতার ছবি শেয়ার করে বলা হয়েছে এটি সাম্প্রতিক ঘটনার দৃশ্য।",
      claimedEn: "[DEMO TEMPLATE] A sample archival rainstorm image is shared claiming it occurred during the current week.",
      spreadSocialJson: JSON.stringify(["Demo Page X (Placeholder)", "Demo Viral Repost Group (Placeholder)"]),
      spreadMediaJson: JSON.stringify([]),
      factBn: "আর্কাইভ হ্যাশ ম্যাচার (dHash) ও রিভার্স ইমেজ সার্চে ছবিটি পূর্ববর্তী বছরের অন্য অঞ্চলের প্রতিবেদন থেকে নেওয়া বলে নমুনা যাচাইয়ে প্রতীয়মান হয়েছে।",
      factEn: "Perceptual dHash matching and reverse image search workflows link the sample frame to an older archived report from a different locality.",
      competingPerspectivesBn: "",
      competingPerspectivesEn: "",
      sourcesJson: JSON.stringify([{ label: "Archive Hash Reference", url: "https://web.archive.org/" }]),
      publishedAt: iso(5),
      updatedAt: iso(4),
    },
    {
      id: "ffi-demo-02",
      factFileId: "ff-demo-01",
      entryNumber: "02",
      anchorSlug: "claim-02-fabricated-card",
      titleBn: "মূলধারার পোর্টালের নামে ভুয়া ফটোকার্ড",
      titleEn: "Fabricated photocard mimicking a mainstream newsroom",
      miniVerdict: "FAKE_PHOTOCARD",
      claimedBn: "[DEMO TEMPLATE] একটি কাল্পনিক ফটোকার্ডে উদ্ধৃতি বসিয়ে তা বড় সংবাদমাধ্যমের বলে দাবি করা হয়েছে।",
      claimedEn: "[DEMO TEMPLATE] A mock photocard inserts a fabricated quote under a lookalike newsroom footer.",
      spreadSocialJson: JSON.stringify(["Demo Meme/News Page (Placeholder)"]),
      spreadMediaJson: JSON.stringify([]),
      factBn: "সংশ্লিষ্ট পোর্টালের ভেরিফায়েড ফেসবুক পেজ, ওয়েবসাইট আর্কাইভ এবং ফন্ট-লেআউট তুলনা করে দেখা যায় এ ধরনের কোনো কার্ড প্রকাশিত হয়নি।",
      factEn: "Comparing against the verified outlet feed, website index, and official font geometry confirms no such card was published.",
      competingPerspectivesBn: "",
      competingPerspectivesEn: "",
      sourcesJson: JSON.stringify([{ label: "Official Cross-Check Example", url: "https://rumorscanner.com/" }]),
      publishedAt: iso(3),
      updatedAt: iso(2),
    },
    {
      id: "ffi-demo-03",
      factFileId: "ff-demo-01",
      entryNumber: "03",
      anchorSlug: "claim-03-conflicting-numbers",
      titleBn: "পরস্পরবিরোধী সংখ্যা ও অযাচাইকৃত বিবৃতি",
      titleEn: "Conflicting figures requiring official & local right of reply",
      miniVerdict: "DISPUTED_UNVERIFIED",
      claimedBn: "[DEMO TEMPLATE] ক্ষয়ক্ষতির পরিমাণ নিয়ে দুটি ভিন্ন সূত্রে পরস্পরবিরোধী তথ্য ছড়াচ্ছে।",
      claimedEn: "[DEMO TEMPLATE] Two distinct sources circulate divergent damage estimates for the fictional incident.",
      spreadSocialJson: JSON.stringify(["Demo Regional Forum (Placeholder)"]),
      spreadMediaJson: JSON.stringify(["Demo Local Portal (Placeholder)"]),
      factBn: "স্বাধীন মাঠপর্যায়ের যাচাই না হওয়া পর্যন্ত আমরা উভয় পক্ষের দাবি পাশাপাশি সংরক্ষণ করছি এবং চূড়ান্ত রায় প্রদান থেকে বিরত থাকছি।",
      factEn: "Until independent primary verification is completed, both accounts are preserved side-by-side without assigning a conclusive false/true verdict.",
      competingPerspectivesBn: "পক্ষ-ক (নমুনা): প্রাথমিক জরিপ অনুযায়ী সংখ্যা কম। পক্ষ-খ (নমুনা): দূরবর্তী ইউনিয়নগুলোর তথ্য এখনো অন্তর্ভুক্ত হয়নি।",
      competingPerspectivesEn: "Perspective A (Placeholder): Initial count reports lower numbers. Perspective B (Placeholder): Remote unions remain uncounted.",
      sourcesJson: JSON.stringify([]),
      publishedAt: iso(1),
      updatedAt: iso(1),
    },
    {
      id: "ffi-demo-04",
      factFileId: "ff-demo-02",
      entryNumber: "01",
      anchorSlug: "template-typography-check",
      titleBn: "টাইপোগ্রাফি ও ফন্ট রেন্ডারিং অমিল শনাক্তকরণ",
      titleEn: "Identifying Bangla typeface & kerning mismatches",
      miniVerdict: "FAKE_PHOTOCARD",
      claimedBn: "[DEMO TEMPLATE] ফটোকার্ডের শিরোনামে যুক্তাক্ষরের গ্লিফ ও লাইন-হাইট আসল কার্ডের চেয়ে আলাদা।",
      claimedEn: "[DEMO TEMPLATE] Sample graphic exhibits inconsistent Bengali conjunct glyphs compared to the outlet baseline.",
      spreadSocialJson: JSON.stringify(["Demo Graphics Sample"]),
      spreadMediaJson: JSON.stringify([]),
      factBn: "স্ক্যানার ল্যাবের Side-by-Side Comparison Slider ব্যবহার করে সন্দেহভাজন কার্ডটি আসল কার্ডের ওপর বসালে মার্জিন ও লোগো-আকারের পার্থক্য স্পষ্ট হয়।",
      factEn: "Using the Scanner Lab Side-by-Side & Wipe Slider against an authentic outlet reference card immediately surfaces margin and logo-scale drift.",
      competingPerspectivesBn: "",
      competingPerspectivesEn: "",
      sourcesJson: JSON.stringify([]),
      publishedAt: iso(10),
      updatedAt: iso(6),
    },
    {
      id: "ffi-demo-05",
      factFileId: "ff-demo-02",
      entryNumber: "02",
      anchorSlug: "template-ela-check",
      titleBn: "Error Level Analysis (ELA) কম্প্রেশন অসঙ্গতি",
      titleEn: "Spot-checking spliced text boxes with Error Level Analysis",
      miniVerdict: "NEEDS_CONTEXT",
      claimedBn: "[DEMO TEMPLATE] একটি কমপ্রেসড স্ক্রিনশটে কেবল ELA দেখেই চূড়ান্ত রায় দেওয়া যাবে কি না।",
      claimedEn: "[DEMO TEMPLATE] Whether ELA alone is sufficient to declare a heavily re-compressed screenshot fake.",
      spreadSocialJson: JSON.stringify([]),
      spreadMediaJson: JSON.stringify([]),
      factBn: "না — ফেসবুক বা মেসেঞ্জারে একাধিকবার শেয়ার হওয়া আসল ছবিতেও ELA আর্টিফ্যাক্ট দেখা যায়। ELA সর্বদা অন্যান্য প্রমাণের (মূল লিংক, ওয়েব আর্কাইভ, ফন্ট তুলনা) সহায়ক হিসেবে ব্যবহার করতে হবে।",
      factEn: "No — repeated social media re-compression creates artifacts on genuine cards too. Treat ELA strictly as a corroborating signal alongside primary source URLs and archive snapshots.",
      competingPerspectivesBn: "",
      competingPerspectivesEn: "",
      sourcesJson: JSON.stringify([]),
      publishedAt: iso(3),
      updatedAt: iso(3),
    },
  ];

  for (const item of demoFactFileItems) {
    await db
      .insert(schema.factFileItems)
      .values(item)
      .onConflictDoNothing({ target: schema.factFileItems.id });
  }

  // 6. Seed Evidence Items with genuine SHA-256 & perceptual dHash of our editorial images
  const demoEvidence = [
    {
      id: "ev-demo-01",
      factCheckId: "fc-demo-01",
      factFileItemId: null,
      labelBn: "[DEMO] এডিটোরিয়াল নমুনা: ELA ফরেনসিক গ্রাফিক",
      labelEn: "[DEMO] Editorial Sample: Forensic ELA Visual",
      evidenceType: "screenshot",
      originalUrl: "https://example.com/demo-evidence-ela",
      archiveUrl: "https://web.archive.org/",
      filePath: "/images/forensic-ela.jpg",
      sha256: imgEla.sha256,
      phash: imgEla.phash,
      mimeType: imgEla.mimeType,
      byteSize: imgEla.byteSize,
      isRedacted: true,
      redactionNote: "Demo template graphic — contains no personal data or real handles.",
      capturedAt: iso(2),
    },
    {
      id: "ev-demo-02",
      factCheckId: "fc-demo-02",
      factFileItemId: "ffi-demo-01",
      labelBn: "[DEMO] এডিটোরিয়াল নমুনা: ভিডিও আর্কাইভ লাইট-টেবিল",
      labelEn: "[DEMO] Editorial Sample: Video Keyframe Light Table",
      evidenceType: "video_frame",
      originalUrl: "https://example.com/demo-evidence-video",
      archiveUrl: "https://archive.today/",
      filePath: "/images/video-archive.jpg",
      sha256: imgVideo.sha256,
      phash: imgVideo.phash,
      mimeType: imgVideo.mimeType,
      byteSize: imgVideo.byteSize,
      isRedacted: false,
      redactionNote: "Illustrative visual asset for testing real dHash archive matching.",
      capturedAt: iso(4),
    },
    {
      id: "ev-demo-03",
      factCheckId: "fc-demo-03",
      factFileItemId: null,
      labelBn: "[DEMO] এডিটোরিয়াল নমুনা: পার্বত্য ল্যান্ডস্কেপ",
      labelEn: "[DEMO] Editorial Sample: CHT Hills Landscape Visual",
      evidenceType: "photo",
      originalUrl: "https://example.com/demo-evidence-hills",
      archiveUrl: "https://web.archive.org/",
      filePath: "/images/cht-hills-editorial.jpg",
      sha256: imgHills.sha256,
      phash: imgHills.phash,
      mimeType: imgHills.mimeType,
      byteSize: imgHills.byteSize,
      isRedacted: false,
      redactionNote: "Safe landscape editorial image; upload this file in Scanner Lab Tab B to test exact dHash matching.",
      capturedAt: iso(6),
    },
    {
      id: "ev-demo-04",
      factCheckId: "fc-demo-05",
      factFileItemId: null,
      labelBn: "[DEMO] এডিটোরিয়াল নমুনা: ফ্যাক্ট ফাইল ডসিয়ার ফোল্ডার",
      labelEn: "[DEMO] Editorial Sample: Fact File Archive Folders",
      evidenceType: "document",
      originalUrl: "https://example.com/demo-evidence-dossier",
      archiveUrl: "https://web.archive.org/",
      filePath: "/images/factfile-dossier.jpg",
      sha256: imgDossier.sha256,
      phash: imgDossier.phash,
      mimeType: imgDossier.mimeType,
      byteSize: imgDossier.byteSize,
      isRedacted: false,
      redactionNote: "Safe archival still life; SHA-256 and dHash computed genuinely on seed.",
      capturedAt: iso(10),
    },
  ];

  for (const ev of demoEvidence) {
    await db
      .insert(schema.evidenceItems)
      .values({ ...ev, createdAt: ev.capturedAt })
      .onConflictDoNothing({ target: schema.evidenceItems.id });
  }

  // 7. Seed i-Unit Investigations & Research Reports
  const demoInvestigations = [
    {
      id: "inv-demo-01",
      slug: "demo-template-iunit-photocard-networks",
      category: "i_unit",
      titleBn: "[DEMO TEMPLATE] আই-ইউনিট তদন্ত: সমন্বিত ভুয়া ফটোকার্ড ও ক্লিকবেট নেটওয়ার্ক বিশ্লেষণের কাঠামো",
      titleEn: "[DEMO TEMPLATE] i-Unit Investigation: Methodology for Mapping Coordinated Fake Photocard Waves",
      summaryBn:
        "পার্বত্য চট্টগ্রামকে ঘিরে সংকটকালীন সময়ে একই ধরনের ডিজাইন টেমপ্লেট, ভুয়া পোর্টাল ও ডোমেইন বয়সের তথ্য বিশ্লেষণ করে কীভাবে সমন্বিত অপপ্রচার চিহ্নিত করা হয়।",
      summaryEn:
        "A long-form template detailing how CHT i-Unit maps coordinated disinformation templates, newly registered lookalike domains (via RDAP), and synchronized narrative spikes.",
      bodyBn:
        "## প্রেক্ষাপট [DEMO TEMPLATE]\nপার্বত্য চট্টগ্রামের তিনটি জেলায় (রাঙ্গামাটি, খাগড়াছড়ি, বান্দরবান) যেকোনো উত্তেজনাকর পরিস্থিতি তৈরি হলে প্রায়ই দেখা যায় মূলধারার গণমাধ্যমের লোগো ও রঙের প্যালেট নকল করে তৈরি ফটোকার্ড একই সময়ে বহু গ্রুপে ছড়িয়ে পড়ে।\n\n## তদন্তের চারটি ধাপ\n১. **টেমপ্লেট ও ফন্ট ফিঙ্গারপ্রিন্টিং:** সন্দেহভাজন ফটোকার্ডগুলোর শিরোনাম ফন্ট, ওয়াটারমার্কের অবস্থান ও JPEG কম্প্রেশন স্তর (ELA) সংরক্ষণ করা।\n২. **ডোমেইন ও RDAP বয়স যাচাই:** অপরিচিত অনলাইন পোর্টালগুলোর রেজিস্ট্রেশন তারিখ স্ক্যানার ল্যাবের Tab D থেকে যাচাই করে নতুন বা ছদ্মবেশী ডোমেইন চিহ্নিত করা।\n৩. **ন্যারেটিভ ক্লাস্টারিং:** Unicode বাংলা ও ইংরেজি টোকেনাইজেশনের মাধ্যমে একই বয়ান বা শব্দচয়ন কোন কোন পেজে পুনাবৃত্ত হচ্ছে তা নির্ণয় করা।\n৪. **ভিকটিম-নিরাপদ আর্কাইভিং:** কোনো সাধারণ নাগরিক, অপ্রাপ্তবয়স্ক বা সংখ্যালঘু সম্প্রদায়ের ব্যক্তির নাম-ছবি প্রকাশের আগে Redaction Studio দিয়ে মুখাবয়ব ও হ্যান্ডেল ঢেকে সংরক্ষণ করা।\n\n## সীমাবদ্ধতা ও নীতিমালা\nকোনো নেটওয়ার্ককে রাষ্ট্রীয় বা রাজনৈতিক কোনো গোষ্ঠীর সাথে সম্পৃক্ত বলে দাবি করার আগে অবশ্যই একাধিক স্বাধীন প্রযুক্তিগত ও উন্মুক্ত সূত্রের (OSINT) প্রমাণ প্রয়োজন। এই প্রতিবেদনটি শুধুমাত্র একটি [DEMO TEMPLATE]।",
      bodyEn:
        "## Background [DEMO TEMPLATE]\nDuring high-tension periods across Rangamati, Khagrachhari, and Bandarban, counterfeit news photocards mimicking reputable Bangladeshi media outlets frequently appear simultaneously across multiple social pages and messaging groups.\n\n## Four-Step i-Unit Workflow\n1. **Template & Typography Fingerprinting:** Document recurring margins, logo scaling errors, and ELA compression patterns using Scanner Lab Tab B.\n2. **Domain Age & RDAP Lookup:** Check registration dates of unfamiliar portals in Tab D to flag newly spun-up impersonation domains.\n3. **Cross-Source Narrative Clustering:** Apply Unicode-normalized Bangla + English tokenization to detect duplicate headlines, wording shifts, and volume spikes.\n4. **Victim-Safe Archiving:** Blur faces, victim identifiers, and personal handles inside the Redaction Studio before exporting archival PNGs.\n\n## Editorial Safeguard\nAttribution of coordinated behavior requires multiple independent technical and open-source indicators. This report is an illustrative [DEMO TEMPLATE].",
      district: "all_cht",
      coverImageUrl: "/images/factfile-dossier.jpg",
      authorName: "CHT i-Unit Desk [Demo]",
      readingMinutes: 5,
      isDemoTemplate: true,
      publishedAt: iso(4),
      updatedAt: iso(1),
    },
    {
      id: "inv-demo-02",
      slug: "demo-template-research-cross-border-clip-recycling",
      category: "research",
      titleBn: "[DEMO TEMPLATE] গবেষণা নোট: দক্ষিণ-পূর্ব এশিয়ার পুরোনো ভিডিও কীভাবে পার্বত্য চট্টগ্রামের নামে পুনর্ব্যবহৃত হয়",
      titleEn: "[DEMO TEMPLATE] Research Note: Patterns of Cross-Border Video Recycling in CHT Rumors",
      summaryBn:
        "মিয়ানমার, থাইল্যান্ড, ভারত, পাকিস্তান ও ল্যাটিন আমেরিকার পুরোনো ক্লিপগুলো যাচাইয়ে বহুভাষিক কিওয়ার্ড (বাংলা, ইংরেজি, বর্মী, থাই, হিন্দি/অসমীয়া) ব্যবহারের কৌশল।",
      summaryEn:
        "A practical research note on reverse-searching keyframes with multilingual keywords across Burmese, Thai, Hindi/Assamese, Bangla, and English.",
      bodyBn:
        "## মূল পর্যবেক্ষণ [DEMO TEMPLATE]\nআন্তর্জাতিক ও আঞ্চলিক সহিংসতা বা প্রাকৃতিক দুর্যোগের অনেক ভিডিও ক্লিপ প্রায়ই স্থান ও তারিখ বাদ দিয়ে পার্বত্য চট্টগ্রামের ঘটনা বলে ছড়িয়ে দেওয়া হয়।\n\n## বহুভাষিক সার্চ কৌশল\n- **মিয়ানমার (Burmese):** রাস্তা, সামরিক বা গ্রামীণ দৃশ্যের সাথে বর্মী কিওয়ার্ড যুক্ত করে সার্চ করুন।\n- **থাইল্যান্ড (Thai):** সাইনবোর্ডের গোল অক্ষর বা যানবাহনের নম্বরপ্লেট শনাক্ত হলে থাই সংবাদমাধ্যমে কিফ্রেম সার্চ করুন।\n- **ভারত / উত্তর-পূর্বাঞ্চল (Hindi / Assamese):** পাহাড়ি ভূ-প্রকৃতির সাথে অসমীয়া বা হিন্দি সংবাদ পোর্টাল মিলিয়ে দেখুন।\n- **ল্যাটিন আমেরিকা:** গ্রামীণ বনভূমি বা সড়কের পুরোনো ক্লিপ প্রায়ই স্প্যানিশ বা পর্তুগিজ সংবাদে প্রথম প্রকাশিত হয়ে থাকে।\n\nস্ক্যানার ল্যাবের **Tab C (Video Keyframe Extractor)** ব্যবহার করে আপনি স্থানীয় ভিডিও থেকে ফ্রেম কেটে এক ক্লিকে Google Lens, TinEye, Yandex ও Bing Visual Search-এ যাচাই করতে পারবেন।",
      bodyEn:
        "## Core Observation [DEMO TEMPLATE]\nClips originating from regional conflicts or weather events across neighboring and distant countries are frequently stripped of timestamps and recycled as local CHT incidents.\n\n## Multilingual Reverse-Search Strategy\n- **Myanmar (Burmese):** Look for distinct road signage, utility poles, and vehicle markings.\n- **Thailand (Thai):** Rounded script signage and green/white plates frequently trace back to older Thai broadcasts.\n- **India / Northeast (Hindi & Assamese):** Similar terrain in neighboring hill states often leads to misattributed landslide or protest clips.\n- **Latin America:** Dense forest/highway videos often first appeared on Spanish- or Portuguese-language news feeds.\n\nUse **Scanner Lab Tab C** to extract keyframes client-side and jump directly into Google Lens, TinEye, Yandex, and Bing Visual Search.",
      district: "all_cht",
      coverImageUrl: "/images/video-archive.jpg",
      authorName: "CHT Research Team [Demo]",
      readingMinutes: 4,
      isDemoTemplate: true,
      publishedAt: iso(9),
      updatedAt: iso(5),
    },
  ];

  for (const inv of demoInvestigations) {
    await db
      .insert(schema.investigations)
      .values(inv)
      .onConflictDoNothing({ target: schema.investigations.slug });
  }

  // 8. Seed real configurable RSS / Atom & GDELT Doc 2.0 Feed Sources (zero API key!)
  const defaultFeedSources = [
    {
      id: "feed-gnews-cht-bn",
      name: "Google News RSS — পার্বত্য চট্টগ্রাম (Bangla)",
      feedType: "rss",
      url: "https://news.google.com/rss/search?q=%E0%A6%AA%E0%A6%BE%E0%A6%B0%E0%A7%8D%E0%A6%AC%E0%A6%A4%E0%A7%8D%E0%A6%AF+%E0%A6%9A%E0%A6%9F%E0%A7%8D%E0%A6%9F%E0%A6%97%E0%A7%8D%E0%A6%B0%E0%A6%BE%E0%A6%AE+OR+%E0%A6%B0%E0%A6%BE%E0%A6%99%E0%A7%8D%E0%A6%97%E0%A6%BE%E0%A6%AE%E0%A6%BE%E0%A6%9F%E0%A6%BF+OR+%E0%A6%96%E0%A6%BE%E0%A6%97%E0%A7%9C%E0%A6%BE%E0%A6%9B%E0%A7%9C%E0%A6%BF+OR+%E0%A6%AC%E0%A6%BE%E0%A6%A8%E0%A7%8D%E0%A6%A6%E0%A6%B0%E0%A6%AC%E0%A6%BE%E0%A6%A8&hl=bn&gl=BD&ceid=BD:bn",
      language: "bn",
      districtFocus: "all_cht",
    },
    {
      id: "feed-gnews-cht-en",
      name: "Google News RSS — CHT & Districts (English)",
      feedType: "rss",
      url: "https://news.google.com/rss/search?q=%22Chittagong+Hill+Tracts%22+OR+Rangamati+OR+Khagrachhari+OR+Bandarban&hl=en-BD&gl=BD&ceid=BD:en",
      language: "en",
      districtFocus: "all_cht",
    },
    {
      id: "feed-gnews-groups-en",
      name: "Google News RSS — CHT Actors & Indigenous Topics",
      feedType: "rss",
      url: "https://news.google.com/rss/search?q=(KNF+OR+UPDF+OR+PCJSS+OR+JSS+OR+%22indigenous%22)+(%22Chittagong+Hill+Tracts%22+OR+Rangamati+OR+Khagrachhari+OR+Bandarban)&hl=en-BD&gl=BD&ceid=BD:en",
      language: "en",
      districtFocus: "all_cht",
    },
    {
      id: "feed-rumor-scanner",
      name: "Rumor Scanner Bangladesh (Google News RSS)",
      feedType: "rss",
      url: "https://news.google.com/rss/search?q=site:rumorscanner.com&hl=bn&gl=BD&ceid=BD:bn",
      language: "bn",
      districtFocus: "national",
    },
    {
      id: "feed-fact-watch",
      name: "Fact-Watch Bangladesh RSS",
      feedType: "rss",
      url: "https://www.fact-watch.org/feed/",
      language: "mixed",
      districtFocus: "national",
    },
    {
      id: "feed-dismislab",
      name: "Dismislab RSS",
      feedType: "rss",
      url: "https://dismislab.com/feed/",
      language: "mixed",
      districtFocus: "national",
    },
    {
      id: "feed-gdelt-cht",
      name: "GDELT Doc 2.0 — Chittagong Hill Tracts",
      feedType: "gdelt",
      url: "https://api.gdeltproject.org/api/v2/doc/doc?query=(%22Chittagong+Hill+Tracts%22+OR+Rangamati+OR+Khagrachhari+OR+Bandarban)&mode=ArtList&maxrecords=25&format=json&sort=DateDesc",
      language: "mixed",
      districtFocus: "all_cht",
    },
  ];

  for (const fsItem of defaultFeedSources) {
    await db
      .insert(schema.feedSources)
      .values({ ...fsItem, isActive: true, createdAt: iso(15) })
      .onConflictDoNothing({ target: schema.feedSources.url });
  }

  // 9. Seed Editable Risk & High-Risk Signal Lexicon (neutral editorial cues; human review only!)
  const defaultRiskKeywords = [
    {
      id: "rk-01",
      term: "নিহত",
      category: "casualty_claim",
      severity: "high",
      language: "bn",
      note: "Flags unverified fatality reports for immediate primary-source cross-check.",
    },
    {
      id: "rk-02",
      term: "killed",
      category: "casualty_claim",
      severity: "high",
      language: "en",
      note: "Flags casualty headlines for human confirmation (never auto-labeled false).",
    },
    {
      id: "rk-03",
      term: "গণহত্যা",
      category: "casualty_claim",
      severity: "high",
      language: "bn",
      note: "High-severity allegation requiring careful official, hospital, and independent checks.",
    },
    {
      id: "rk-04",
      term: "ব্রেকিং",
      category: "recurring_trope",
      severity: "low",
      language: "bn",
      note: "Sensational urgency framing often present in viral unverified posts.",
    },
    {
      id: "rk-05",
      term: "ভাইরাল ভিডিও",
      category: "recurring_trope",
      severity: "medium",
      language: "bn",
      note: "Check for recycled old or foreign clips via Tab C keyframe extractor.",
    },
    {
      id: "rk-06",
      term: "ফটোকার্ড",
      category: "impersonation",
      severity: "medium",
      language: "bn",
      note: "Inspect template typography and official outlet links for fake photocards.",
    },
    {
      id: "rk-07",
      term: "গুজব",
      category: "recurring_trope",
      severity: "low",
      language: "bn",
      note: "Direct rumor discussion cue.",
    },
    {
      id: "rk-08",
      term: "অবরোধ",
      category: "district_cue",
      severity: "medium",
      language: "bn",
      note: "Road blockade / hartal claims frequently circulate outdated notices.",
    },
    {
      id: "rk-09",
      term: "বলেছেন",
      category: "fake_quote",
      severity: "low",
      language: "bn",
      note: "Pair with verification of attributed quotes from public officials or leaders.",
    },
    {
      id: "rk-10",
      term: "fake news",
      category: "recurring_trope",
      severity: "low",
      language: "en",
      note: "Debunk or counter-claim signal in English feeds.",
    },
    {
      id: "rk-11",
      term: "misinformation",
      category: "recurring_trope",
      severity: "low",
      language: "en",
      note: "Research/fact-check signal in English feeds.",
    },
    {
      id: "rk-12",
      term: "বহিরাগত সন্ত্রাসী",
      category: "slur_dehumanizing",
      severity: "high",
      language: "bn",
      note: "Dehumanizing/blanket-labeling trope cue — strictly human review.",
    },
    {
      id: "rk-13",
      term: "clash",
      category: "casualty_claim",
      severity: "medium",
      language: "en",
      note: "Verify date, district, and primary statements on reported clashes.",
    },
    {
      id: "rk-14",
      term: "সংঘর্ষ",
      category: "casualty_claim",
      severity: "medium",
      language: "bn",
      note: "Verify date, location, and competing perspectives.",
    },
    {
      id: "rk-15",
      term: "হামলা",
      category: "casualty_claim",
      severity: "medium",
      language: "bn",
      note: "Cross-check official briefings and local sources before publishing.",
    },
  ];

  for (const rk of defaultRiskKeywords) {
    await db
      .insert(schema.riskKeywords)
      .values({
        ...rk,
        normalizedTerm: normalizeText(rk.term),
        isActive: true,
        createdAt: iso(15),
      })
      .onConflictDoNothing({ target: schema.riskKeywords.term });
  }

  // 10. Seed sample [DEMO TEMPLATE] triage submissions
  const demoTriage = [
    {
      id: "tri-demo-01",
      trackingCode: "CHT-DEMO-1001",
      sourceType: "public_tip",
      claimText:
        "[DEMO TEMPLATE] রাঙ্গামাটির একটি কাল্পনিক সড়ক বন্ধের বিজ্ঞপ্তি নিয়ে সামাজিক মাধ্যমে পোস্ট ঘুরছে। মূল উৎস যাচাই করা প্রয়োজন।",
      suspectUrl: "https://example.com/demo-tip-1",
      district: "rangamati",
      platform: "facebook",
      submitterNote: "Sample triage submission demonstrating the Editor Queue workflow.",
      contactOptional: "",
      status: "investigating",
      createdAt: iso(2),
      updatedAt: iso(1),
    },
    {
      id: "tri-demo-02",
      trackingCode: "CHT-DEMO-1002",
      sourceType: "feed_hit",
      claimText:
        "[DEMO TEMPLATE] একটি অপরিচিত পোর্টাল থেকে পুরোনো ভিডিও ক্লিপ নতুন তারিখ দিয়ে শেয়ার করার অভিযোগ।",
      suspectUrl: "https://example.com/demo-tip-2",
      district: "khagrachhari",
      platform: "youtube",
      submitterNote: "Flagged sample item for keyframe verification in Scanner Lab Tab C.",
      contactOptional: "",
      status: "new",
      createdAt: iso(1),
      updatedAt: iso(1),
    },
  ];

  for (const ts of demoTriage) {
    await db
      .insert(schema.triageSubmissions)
      .values(ts)
      .onConflictDoNothing({ target: schema.triageSubmissions.trackingCode });
  }

  // 11. Seed initial audit log entry
  await db
    .insert(schema.auditLogs)
    .values({
      id: "audit-demo-01",
      userId: "user-admin-bootstrap",
      userEmail: adminEmail,
      action: "SEED_INITIALIZED",
      entityType: "system",
      entityId: "bootstrap",
      detailsJson: JSON.stringify({ note: "Seeded [DEMO TEMPLATE] editorial data and live RSS/GDELT watchlist." }),
      createdAt: iso(1),
    })
    .onConflictDoNothing({ target: schema.auditLogs.id });

  console.log("Seed completed successfully!");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
