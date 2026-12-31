import { ShieldCheck } from "lucide-react";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const locale = await getServerLocale();
  const sp = await searchParams;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-6 border-b border-[var(--border-subtle)] pb-5">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-[#0f4c5c] px-2.5 py-0.5 text-xs font-bold uppercase text-white">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {locale === "bn" ? "সম্পাদকীয় ড্যাশবোর্ড" : "Editorial Admin"}
        </div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">
          {locale === "bn" ? "অটো-অ্যালার্ট ইনবক্স, ট্রায়াজ কিউ ও কন্টেন্ট ব্যবস্থাপনা" : "Auto-Alerts, Triage Queue & Editorial Workflow"}
        </h1>
      </header>
      <AdminDashboardClient initialTab={sp.tab || "alerts"} />
    </div>
  );
}
