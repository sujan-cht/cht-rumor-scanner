import Link from "next/link";
import { ShieldCheck, WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0f4c5c] text-white shadow-sm">
        <WifiOff className="h-8 w-8" aria-hidden="true" />
      </span>
      <h1 className="font-display mt-6 text-2xl font-bold sm:text-3xl">
        ইন্টারনেট সংযোগ বিচ্ছিন্ন / You are offline
      </h1>
      <p className="text-muted mt-3 text-sm leading-relaxed sm:text-base">
        সর্বশেষ ফ্যাক্ট-চেক ও লাইভ ফিড দেখার জন্য ইন্টারনেট সংযোগ চালু করুন। তবে পূর্বে ভিজিট করা পৃষ্ঠা ও ব্রাউজার-ভিত্তিক ফরেনসিক ল্যাব (ছবি/ভিডিও যাচাই) অফলাইনেও চলতে পারে।
      </p>

      <div className="surface-card mt-6 w-full space-y-2.5 rounded-xl p-5 text-left text-sm">
        <h2 className="font-display flex items-center gap-2 font-bold">
          <ShieldCheck className="brand-text h-4 w-4" aria-hidden="true" />
          দ্রুত SIFT অফলাইন চেকলিস্ট
        </h2>
        <ul className="text-muted list-disc space-y-1 pl-5 text-xs sm:text-sm">
          <li><strong>Stop:</strong> আবেগপ্রবণ বা ভয়ের পোস্ট সাথে সাথে শেয়ার করবেন না।</li>
          <li><strong>Investigate:</strong> কে পোস্ট করেছে ও ডোমেইন নামটি আসল কি না দেখুন।</li>
          <li><strong>Find:</strong> নেটওয়ার্ক ফিরলে একাধিক মূলধারার গণমাধ্যমে মিলিয়ে নিন।</li>
          <li><strong>Trace:</strong> পুরোনো ছবি/ভিডিও কি না জানতে রিভার্স সার্চ করুন।</li>
        </ul>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="brand-bg inline-flex min-h-11 items-center rounded-lg px-5 py-2.5 text-sm font-bold"
        >
          হোমে ফিরে যান
        </Link>
        <Link
          href="/scanner?tab=analyze"
          className="surface-card inline-flex min-h-11 items-center rounded-lg px-5 py-2.5 text-sm font-bold"
        >
          অফলাইন বিশ্লেষক
        </Link>
      </div>
    </div>
  );
}
