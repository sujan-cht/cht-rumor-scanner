import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CHT Fact Checker — সিএইচটি ফ্যাক্ট চেকার",
    short_name: "CHT Fact Checker",
    description:
      "পার্বত্য চট্টগ্রামের আদিবাসী, জুম্ম ও পাহাড়ি জনগোষ্ঠী-কেন্দ্রিক অপতথ্য যাচাই ও সম্পাদকীয় ফ্যাক্ট-চেকিং হাব।",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F7F7F5",
    theme_color: "#0F4C5C",
    lang: "bn",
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
        name: "ট্রেন্ডিং অ্যালার্ট",
        short_name: "ট্রেন্ডিং",
        url: "/trending",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "গুজব রিপোর্ট করুন",
        short_name: "রিপোর্ট",
        url: "/submit",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "সোর্স ও গাইড",
        short_name: "সোর্স",
        url: "/sources",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
    share_target: {
      action: "/submit",
      method: "GET",
      params: {
        title: "title",
        text: "text",
        url: "url",
      },
    },
  };
}
