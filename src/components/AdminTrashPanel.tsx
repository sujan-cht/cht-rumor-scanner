"use client";

import { useState } from "react";
import { AlertTriangle, RotateCcw, Trash2 } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { formatBilingualDateTime } from "@/lib/i18n";
import type { TrashEntityType, TrashItemSummary } from "@/lib/types";

const TYPE_LABELS: Record<TrashEntityType, { bn: string; en: string }> = {
  fact_check: { bn: "ফ্যাক্ট-চেক", en: "Fact-Check" },
  fact_file: { bn: "ফ্যাক্ট ফাইল", en: "Fact File" },
  triage_submission: { bn: "টিপ / ট্রায়াজ", en: "Triage Tip" },
  admin_alert: { bn: "অটো-অ্যালার্ট", en: "Auto-Alert" },
  feed_hit: { bn: "ফিড হিট", en: "Feed Hit" },
};

export function AdminTrashPanel({
  items,
  onRestore,
  onPermanentDelete,
  onEmptyTrash,
}: {
  items: TrashItemSummary[];
  onRestore: (entityType: TrashEntityType, id: string) => Promise<void>;
  onPermanentDelete: (entityType: TrashEntityType, id: string) => Promise<void>;
  onEmptyTrash: (entityType?: TrashEntityType) => Promise<void>;
}) {
  const { locale } = useLanguage();
  const [filterType, setFilterType] = useState<"all" | TrashEntityType>("all");
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const visible = items.filter((item) => filterType === "all" || item.entityType === filterType);

  return (
    <div className="space-y-4">
      <div className="app-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setFilterType("all")}
            className={`min-h-8 rounded-lg px-2.5 py-1 font-bold ${
              filterType === "all" ? "brand-bg" : "surface-subtle"
            }`}
          >
            {locale === "bn" ? "সব" : "All"} ({items.length})
          </button>
          {(Object.keys(TYPE_LABELS) as TrashEntityType[]).map((et) => {
            const count = items.filter((i) => i.entityType === et).length;
            if (count === 0 && filterType !== et) return null;
            return (
              <button
                key={et}
                type="button"
                onClick={() => setFilterType(et)}
                className={`min-h-8 rounded-lg px-2.5 py-1 font-bold ${
                  filterType === et ? "brand-bg" : "surface-subtle"
                }`}
              >
                {locale === "bn" ? TYPE_LABELS[et].bn : TYPE_LABELS[et].en} ({count})
              </button>
            );
          })}
        </div>

        {visible.length > 0 && (
          <div className="flex items-center gap-2 text-xs">
            {!confirmEmpty ? (
              <button
                type="button"
                onClick={() => setConfirmEmpty(true)}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-red-700/40 bg-red-500/10 px-3 py-1 font-bold text-red-700 dark:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {locale === "bn" ? "ট্র্যাশ খালি করুন" : "Empty Trash"}
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-lg border border-red-700/50 bg-red-500/15 px-2.5 py-1">
                <AlertTriangle className="h-3.5 w-3.5 text-red-700 dark:text-red-300" aria-hidden="true" />
                <span className="font-bold text-red-800 dark:text-red-200">
                  {locale === "bn" ? "স্থায়ীভাবে সব মুছবেন?" : "Delete all permanently?"}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    setBusyKey("EMPTY_ALL");
                    await onEmptyTrash(filterType === "all" ? undefined : filterType);
                    setConfirmEmpty(false);
                    setBusyKey(null);
                  }}
                  disabled={busyKey === "EMPTY_ALL"}
                  className="rounded bg-red-700 px-2 py-0.5 font-bold text-white"
                >
                  {locale === "bn" ? "হ্যাঁ, মুছুন" : "Yes"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEmpty(false)}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 font-semibold"
                >
                  {locale === "bn" ? "না" : "Cancel"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <p className="surface-subtle rounded-xl px-4 py-2.5 text-xs text-[var(--ink-muted)]">
        {locale === "bn"
          ? "ট্র্যাশে থাকা কোনো তথ্য পাবলিক সাইট, সার্চ বা পরিসংখ্যানে প্রদর্শিত হয় না। 'রিস্টোর করুন' বাটনে ক্লিক করলে তথ্যটি আগের স্ট্যাটাসে (যেমন Published/Draft/Unread) ফিরে যাবে।"
          : "Items in Trash are hidden from all public pages, search, and analytics. Clicking Restore returns each item to its previous status."}
      </p>

      {visible.length === 0 ? (
        <div className="app-card text-muted rounded-2xl p-10 text-center text-sm">
          {locale === "bn" ? "ট্র্যাশ বর্তমানে খালি।" : "Trash is currently empty."}
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => {
            const key = `${item.entityType}:${item.id}`;
            const label = TYPE_LABELS[item.entityType];
            const isConfirming = confirmDeleteKey === key;
            return (
              <article key={key} className="app-card space-y-2 rounded-2xl p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#0f4c5c] px-2 py-0.5 font-bold text-white">
                      {locale === "bn" ? label.bn : label.en}
                    </span>
                    <span className="surface-subtle rounded px-2 py-0.5 font-mono">
                      {locale === "bn" ? "পূর্বের স্ট্যাটাস:" : "Was:"} {item.previousStatus}
                    </span>
                    {item.deletedBy && (
                      <span className="text-muted">
                        {locale === "bn" ? "রিমুভ করেছেন:" : "By:"} {item.deletedBy}
                      </span>
                    )}
                  </div>
                  <span className="text-muted">{formatBilingualDateTime(item.deletedAt, locale)}</span>
                </div>

                <h3 className="font-display text-sm font-bold leading-snug sm:text-base">
                  {locale === "bn" ? item.titleBn : item.titleEn}
                </h3>

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                  <button
                    type="button"
                    disabled={busyKey === key}
                    onClick={async () => {
                      setBusyKey(key);
                      await onRestore(item.entityType, item.id);
                      setBusyKey(null);
                    }}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-emerald-700/40 bg-emerald-500/15 px-3 py-1 font-bold text-emerald-900 hover:bg-emerald-500/25 dark:text-emerald-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    {locale === "bn" ? "রিস্টোর করুন" : "Restore"}
                  </button>

                  {!isConfirming ? (
                    <button
                      type="button"
                      disabled={busyKey === key}
                      onClick={() => setConfirmDeleteKey(key)}
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-red-700/35 bg-red-500/10 px-3 py-1 font-bold text-red-700 hover:bg-red-500/20 dark:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {locale === "bn" ? "স্থায়ীভাবে মুছুন" : "Delete Permanently"}
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-red-700 dark:text-red-300">
                        {locale === "bn" ? "নিশ্চিত?" : "Confirm?"}
                      </span>
                      <button
                        type="button"
                        disabled={busyKey === key}
                        onClick={async () => {
                          setBusyKey(key);
                          await onPermanentDelete(item.entityType, item.id);
                          setConfirmDeleteKey(null);
                          setBusyKey(null);
                        }}
                        className="rounded-lg bg-red-700 px-2.5 py-1 font-bold text-white"
                      >
                        {locale === "bn" ? "হ্যাঁ" : "Yes"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="surface-subtle rounded-lg px-2.5 py-1 font-semibold"
                      >
                        {locale === "bn" ? "বাতিল" : "Cancel"}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
