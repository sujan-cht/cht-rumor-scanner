"use client";

import Link from "next/link";
import { BookmarkX, Share2, X } from "lucide-react";
import { useEditorial } from "./EditorialProvider";
import { useLanguage } from "./LanguageProvider";
import { VerdictBadge } from "./VerdictBadge";

export function SavedDrawer() {
  const { savedOpen, setSavedOpen, savedItems, toggleSave, openShareStudio } = useEditorial();
  const { locale } = useLanguage();

  if (!savedOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={locale === "bn" ? "সংরক্ষিত অফলাইন পাঠ্যতালিকা" : "Saved Offline Reading List"}
      onClick={() => setSavedOpen(false)}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3.5">
          <div>
            <h2 className="text-base font-bold">
              {locale === "bn"
                ? `সংরক্ষিত (${savedItems.length})`
                : `Saved Offline (${savedItems.length})`}
            </h2>
            <p className="text-muted text-xs">
              {locale === "bn"
                ? "দুর্বল নেটওয়ার্কেও পড়ার জন্য আপনার ডিভাইসে সংরক্ষিত"
                : "Stored locally on your device for offline reading"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSavedOpen(false)}
            aria-label={locale === "bn" ? "বন্ধ করুন" : "Close saved list"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {savedItems.length === 0 ? (
            <div className="surface-subtle rounded-xl p-6 text-center text-sm text-[var(--ink-secondary)]">
              {locale === "bn"
                ? "এখনো কোনো ফ্যাক্ট-চেক সংরক্ষণ করা হয়নি। কার্ডের বুকমার্ক আইকনে ট্যাপ করে অফলাইনে পড়ার জন্য সেভ করুন।"
                : "No saved fact-checks yet. Tap the bookmark icon on any card to keep it offline."}
            </div>
          ) : (
            <div className="space-y-3">
              {savedItems.map((item) => (
                <article
                  key={item.id}
                  className="surface-card space-y-2 rounded-xl p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <VerdictBadge verdict={item.verdict} locale={locale} size="xs" />
                    <span className="text-muted text-[11px]">{item.sourceOutlet}</span>
                  </div>
                  <Link
                    href={`/fact-checks/${item.slug}`}
                    onClick={() => setSavedOpen(false)}
                    className="block text-[15px] font-semibold leading-snug hover:text-[var(--brand-primary)]"
                  >
                    {locale === "bn" ? item.titleBn : item.titleEn}
                  </Link>
                  <p className="text-muted line-clamp-2 text-xs leading-relaxed">
                    {locale === "bn" ? item.quickTruthBn : item.quickTruthEn}
                  </p>
                  <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSavedOpen(false);
                        openShareStudio(item);
                      }}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {locale === "bn" ? "শেয়ার কার্ড" : "Share Card"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSave(item)}
                      className="text-muted inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold hover:text-[#B91C1C]"
                    >
                      <BookmarkX className="h-3.5 w-3.5" aria-hidden="true" />
                      {locale === "bn" ? "সরান" : "Remove"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
