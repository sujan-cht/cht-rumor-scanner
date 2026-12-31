import { ShieldCheck } from "lucide-react";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const locale = await getServerLocale();
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-8 border-b border-[var(--border-subtle)] pb-5">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded bg-[#0f4c5c] px-2.5 py-0.5 text-xs font-bold uppercase text-white">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {locale === "bn" ? "সম্পাদকীয় ড্যাশবোর্ড" : "Editorial Admin"}
        </div>
        <h1 className="font-display text-3xl font-bold">
          {locale === "bn" ? "ট্রায়াজ কিউ ও কন্টেন্ট ব্যবস্থাপনা" : "Triage Queue & Editorial Workflow"}
        </h1>
      </header>
      <AdminDashboardClient />
    </div>
  );
}
