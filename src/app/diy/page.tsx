import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, Film, Globe, ImageOff, Shield } from "lucide-react";
import { HandbookClient } from "@/components/HandbookClient";
import { getServerLocale } from "@/lib/i18n-server";

export default async function DiyFactCheckPage() {
  const locale = await getServerLocale();

  const guides = [
    {
      icon: Film,
      titleBn: "১. পুরোনো বা বিদেশি ভিডিও শনাক্ত করবেন কীভাবে",
      titleEn: "1. How to Spot Recycled Old or Foreign Videos",
      stepsBn: [
        "ভিডিওটি স্ক্যানার ল্যাবের Tab C-তে আপলোড করে ৩–৫টি পরিষ্কার কিফ্রেম (শুরু, মধ্যভাগ ও শেষ) আলাদা করুন।",
        "Google Lens, TinEye, Yandex ও Bing Visual Search-এ ফ্রেমগুলো সার্চ করুন — বিশেষত মিয়ানমার, থাইল্যান্ড, ভারত, পাকিস্তান বা ল্যাটিন আমেরিকার পুরোনো সংবাদ মিলিয়ে দেখুন।",
        "রাস্তার সাইনবোর্ডের অক্ষর, বিদ্যুতের খুঁটির ধরন, গাড়ির নম্বর প্লেট ও আবহাওয়া পার্বত্য চট্টগ্রামের সাথে মেলে কি না যাচাই করুন।",
      ],
      stepsEn: [
        "Upload the clip into Scanner Lab Tab C and capture 3–5 clear keyframes across the timeline.",
        "Reverse-search each frame across Google Lens, TinEye, Yandex, and Bing — checking older reports from Myanmar, Thailand, India, Pakistan, and Latin America.",
        "Inspect road signage scripts, vehicle license plates, utility poles, and seasonal foliage against the claimed CHT location and date.",
      ],
    },
    {
      icon: ImageOff,
      titleBn: "২. ভুয়া সংবাদ ফটোকার্ড ধরার উপায়",
      titleEn: "2. How to Verify Suspect News Photocards",
      stepsBn: [
        "সংশ্লিষ্ট মূলধারার গণমাধ্যমের ভেরিফায়েড ফেসবুক পেজ, ওয়েবসাইট ও ইউটিউবে একই তারিখ ও শিরোনাম খুঁজুন।",
        "স্ক্যানার ল্যাবের Tab B-তে আসল কার্ডের সাথে সন্দেহভাজন কার্ডের Side-by-Side Wipe Slider মিলিয়ে ফন্ট, যুক্তাক্ষর ও লোগোর অবস্থান পরীক্ষা করুন।",
        "সন্দেহজনক ফটোকার্ডের শিরোনাম অংশে Error Level Analysis (ELA) চালিয়ে দেখুন; তবে মনে রাখবেন, ফেসবুকে বারবার শেয়ার হলে আসল ছবিতেও হালকা ELA পার্থক্য তৈরি হয়।",
      ],
      stepsEn: [
        "Search the outlet's verified website and official Facebook page for the exact headline and date.",
        "Load both cards into Scanner Lab Tab B's Side-by-Side Wipe Slider to catch font, Bengali conjunct, margin, or logo mismatches.",
        "Run Error Level Analysis (ELA) on headline text boxes — always remembering heavy social re-compression affects authentic images too.",
      ],
    },
    {
      icon: Eye,
      titleBn: "৩. এআই-সৃষ্ট (AI-Generated) ছবি চেনার চেকলিস্ট",
      titleEn: "3. Checking Suspected AI-Generated Images",
      stepsBn: [
        "স্ক্যানার ল্যাবের Tab B (EXIF/XMP/C2PA Inspector) দিয়ে ছবিটি ব্রাউজারেই পরীক্ষা করুন — কোনো সার্ভারে আপলোড হয় না।",
        "C2PA, Photoshop, DigitalSourceType, বা AI জেনারেটরের মেটাডেটা ট্যাগ আছে কি না দেখুন।",
        "হাতের আঙুল, বাংলা/ইংরেজি লেখা, পানির প্রতিফলন, ছায়ার দিক ও ভিড়ের পেছনের মুখাবয়বগুলো জুম করে দেখুন।",
      ],
      stepsEn: [
        "Inspect metadata locally inside Scanner Lab Tab B (EXIF/XMP/IPTC/C2PA) — sensitive files never leave your browser.",
        "Check for Photoshop history, DigitalSourceType, or generative-AI provenance flags.",
        "Zoom into background text, hands, reflections, shadow angles, and distant faces for synthetic artifacts.",
      ],
    },
    {
      icon: Globe,
      titleBn: "৪. অপরিচিত অনলাইন পোর্টাল ও ডোমেইন বয়স যাচাই",
      titleEn: "4. Inspecting Unfamiliar Portals & Domain Age",
      stepsBn: [
        "স্ক্যানার ল্যাবের Tab D-তে লিংকটি পেস্ট করে HTTP রিডাইরেক্ট চেইন, canonical URL, OpenGraph ও প্রকাশের তারিখ দেখুন।",
        "পাবলিক RDAP লুকআপ দিয়ে দেখুন ডোমেইনটি কত দিন আগে তৈরি হয়েছে — গুজব ছড়াতে প্রায়ই কয়েক সপ্তাহ পুরোনো ক্লোন ডোমেইন ব্যবহার করা হয়।",
        "তথ্য মুছে যাওয়ার আগে Wayback Machine বা archive.today-এ স্থায়ী স্ন্যাপশট সংরক্ষণ করুন।",
      ],
      stepsEn: [
        "Paste suspect links into Scanner Lab Tab D to inspect redirect chains, canonical URLs, OpenGraph authors, and timestamps.",
        "Use the RDAP Domain Age lookup to flag newly registered lookalike or impersonation portals.",
        "Preserve a permanent Wayback Machine or archive.today snapshot before sharing or debunking.",
      ],
    },
    {
      icon: Shield,
      titleBn: "৫. ভিকটিম নিরাপত্তা ও দায়িত্বশীল আর্কাইভিং",
      titleEn: "5. Victim Safety & Responsible Archiving",
      stepsBn: [
        "স্ক্রিনশট ভিডিও বা সামাজিক মাধ্যমে প্রকাশের আগে Tab B-এর Redaction Studio দিয়ে সাধারণ নাগরিক, অপ্রাপ্তবয়স্ক ও ভিকটিমদের মুখ এবং ব্যক্তিগত ফোন নম্বর/হ্যান্ডেল ব্লার করুন।",
        "বিদ্বেষমূলক গালিগালাজ বা অমানবিক শব্দ হুবহু প্রচার না করে প্রয়োজনে ঢেকে রেখে বা নিরপেক্ষ ভাষায় উদ্ধৃত করুন।",
        "যেসব দাবি স্বাধীনভাবে নিশ্চিত করা যায়নি সেগুলোকে 'মিথ্যা' না বলে 'অযাচাইকৃত / বিতর্কিত' হিসেবে উল্লেখ করুন।",
      ],
      stepsEn: [
        "Use Tab B's Blur & Redaction Studio to anonymize victims, minors, private handles, and phone numbers BEFORE exporting PNG screenshots.",
        "Avoid amplifying slurs or graphic hate speech verbatim; redact or paraphrase neutrally.",
        "Label unconfirmed or conflicting claims as Disputed / Unverified rather than prematurely calling them False.",
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-10 border-b border-[var(--border-subtle)] pb-6">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">
          {locale === "bn"
            ? "ডিআইওয়াই ফ্যাক্ট-চেক গাইড (নিজেই যাচাই করুন)"
            : "DIY Fact Check Guide — Verify Claims Yourself"}
        </h1>
        <p className="text-muted mt-2 max-w-3xl text-sm leading-relaxed sm:text-base">
          {locale === "bn"
            ? "সাংবাদিক, ভিডিও ক্রিয়েটর, শিক্ষার্থী ও সচেতন পাঠকদের জন্য ব্যবহারিক নির্দেশিকা — কীভাবে পুরোনো/বিদেশি ক্লিপ, ভুয়া ফটোকার্ড ও এআই ছবি শনাক্ত করবেন।"
            : "A practical field handbook for journalists, video creators, researchers, and readers investigating claims from the Chittagong Hill Tracts."}
        </p>
        <div className="mt-5">
          <Link
            href="/scanner"
            className="brand-bg inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-bold hover:opacity-90"
          >
            {locale === "bn" ? "স্ক্যানার ল্যাবে অনুশীলন করুন" : "Practice inside Scanner Lab"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <div className="space-y-6">
        {guides.map((guide, i) => {
          const Icon = guide.icon;
          const steps = locale === "bn" ? guide.stepsBn : guide.stepsEn;
          return (
            <section key={i} className="app-card rounded-2xl p-5 sm:p-6">
              <h2 className="font-display flex items-center gap-2.5 text-xl font-bold">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0f4c5c]/10 text-[#0f4c5c] dark:bg-[#4fb3bf]/20 dark:text-[#4fb3bf]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>{locale === "bn" ? guide.titleBn : guide.titleEn}</span>
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed sm:text-base">
                {steps.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <div className="mt-10 border-t border-[var(--border-subtle)] pt-8">
        <HandbookClient />
      </div>
    </div>
  );
}
