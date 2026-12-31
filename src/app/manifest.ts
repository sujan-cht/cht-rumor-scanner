import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "সিএইচটি রিউমার স্ক্যানার | CHT Rumor Scanner",
    short_name: "CHT Scanner",
    description:
      "পার্বত্য চট্টগ্রাম ও আদিবাসী জনগোষ্ঠী-কেন্দ্রিক দ্বিভাষিক ফ্যাক্ট-চেকিং, গুজব ও বিদ্বেষ পর্যবেক্ষণ, ফরেনসিক ল্যাব ও ডিজিটাল আর্কাইভ অ্যাপ।",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f8f7f4",
    theme_color: "#0f4c5c",
    lang: "bn",
    dir: "ltr",
    categories: ["news", "education", "utilities"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "দ্রুত দাবি বিশ্লেষণ / Quick Analyze",
        short_name: "বিশ্লেষণ",
        url: "/scanner?tab=analyze",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "তথ্য / গুজব রিপোর্ট করুন",
        short_name: "রিপোর্ট",
        url: "/submit",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "ফ্যাক্ট-চেকিং হ্যান্ডবুক / DIY",
        short_name: "হ্যান্ডবুক",
        url: "/diy",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "লাইভ ফিড মনিটর",
        short_name: "মনিটর",
        url: "/scanner?tab=feeds",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
    share_target: {
      action: "/submit",
      method: "GET",
      params: {
        title: "shared_title",
        text: "shared_text",
        url: "shared_url",
      },
    },
  };
}
