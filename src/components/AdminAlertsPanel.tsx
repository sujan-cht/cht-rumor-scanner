"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCheck,
  ExternalLink,
  FilePlus2,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { getAlertLevelMeta, getDisorderMeta, getDistrictLabel, getTacticMeta } from "@/lib/constants";
import { formatBilingualDateTime } from "@/lib/i18n";
import { safeHref } from "@/lib/sanitize";
import type { AdminAlertRecord } from "@/lib/types";

function parseJsonArray(raw: string | undefined | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function AdminAlertsPanel({
  alerts,
  unreadCount,
  onRefresh,
  onAction,
  onDelete,
  onOpenInComposer,
  notificationsEnabled,
  onToggleNotifications,
}: {
  alerts: AdminAlertRecord[];
  unreadCount: number;
  onRefresh: () => void;
  onAction: (id: string | undefined, action: "mark_read" | "mark_reviewing" | "dismiss" | "promote_triage" | "mark_all_read") => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpenInComposer: (alert: AdminAlertRecord) => void;
  notificationsEnabled: boolean;
  onToggleNotifications: () => void;
}) {
  const { locale } = useLanguage();
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");

  const visible = alerts.filter((a) => {
    if (statusFilter !== "all" && a.status !== statusFilter) return false;
    if (severityFilter !== "all" && a.alertLevel !== severityFilter) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="app-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Filter alert status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 py-1.5 font-semibold"
          >
            <option value="all">{locale === "bn" ? "সব স্ট্যাটাস" : "All statuses"}</option>
            <option value="unread">{locale === "bn" ? "অপঠিত" : "Unread"}</option>
            <option value="reviewing">{locale === "bn" ? "পর্যালোচনাধীন" : "Reviewing"}</option>
            <option value="promoted">{locale === "bn" ? "ট্রায়াজে প্রেরিত" : "Promoted"}</option>
            <option value="dismissed">{locale === "bn" ? "বাতিল" : "Dismissed"}</option>
          </select>

          <select
            aria-label="Filter alert severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="min-h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 py-1.5 font-semibold"
          >
            <option value="all">{locale === "bn" ? "সব ঝুঁকি স্তর" : "All severities"}</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleNotifications}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              notificationsEnabled
                ? "border-emerald-700/40 bg-emerald-500/15 text-emerald-900 dark:text-emerald-200"
                : "border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
            }`}
          >
            {notificationsEnabled ? <BellRing className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
            <span>
              {notificationsEnabled
                ? locale === "bn" ? "ডেস্কটপ অ্যালার্ট চালু" : "Alerts On"
                : locale === "bn" ? "ব্রাউজার অ্যালার্ট চালু করুন" : "Enable Pop-up Alerts"}
            </span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => onAction(undefined, "mark_all_read")}
              className="surface-subtle inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              {locale === "bn" ? "সব পঠিত করুন" : "Mark All Read"}
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh alerts"
            className="surface-subtle inline-flex min-h-9 items-center justify-center rounded-lg px-2.5 py-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="app-card text-muted rounded-2xl p-8 text-center text-sm">
          {locale === "bn"
            ? "কোনো অটো-অ্যালার্ট পাওয়া যায়নি। লাইভ ফিড স্ক্যান, টিপ-লাইন, PWA শেয়ার বা ইনবাউন্ড ওয়েবহুক থেকে ঝুঁকিপূর্ণ কন্টেন্ট এলে এখানে তাৎক্ষণিকভাবে দেখা যাবে।"
            : "No alerts match your filters. Auto-flagged items from RSS/GDELT feeds, public tips, PWA shares, bookmarklets, and external watchers appear here immediately."}
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((alert) => {
            const lm = getAlertLevelMeta(alert.alertLevel);
            const dm = getDisorderMeta(alert.disorderType);
            const districts = parseJsonArray(alert.districtsJson);
            const targets = parseJsonArray(alert.matchedTargetsJson);
            const tactics = parseJsonArray(alert.manipulationTacticsJson);
            const channels = parseJsonArray(alert.deliveredChannelsJson);
            const reasons = parseJsonArray(locale === "bn" ? alert.reasonsBnJson : alert.reasonsEnJson);

            return (
              <article
                key={alert.id}
                className={`app-card space-y-3 rounded-2xl p-4 sm:p-5 ${
                  alert.status === "unread" ? "ring-1 ring-[var(--brand-primary)]/40" : "opacity-90"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    {alert.status === "unread" && (
                      <span className="rounded bg-[#0f4c5c] px-2 py-0.5 text-white">NEW</span>
                    )}
                    <span className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 ${lm.badgeClass}`}>
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      {locale === "bn" ? lm.labelBn : lm.labelEn} ({alert.riskScore}/100)
                    </span>
                    {dm && (
                      <span className={`rounded border px-2 py-0.5 ${dm.badgeClass}`}>
                        {locale === "bn" ? dm.labelBn : dm.labelEn}
                      </span>
                    )}
                    <span className="surface-subtle rounded px-2 py-0.5 uppercase">
                      {alert.sourceType}
                    </span>
                  </div>
                  <span className="text-muted text-[11px]">
                    {formatBilingualDateTime(alert.createdAt, locale)}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-base font-bold leading-snug sm:text-lg">
                    {alert.title}
                  </h3>
                  <p className="text-muted mt-1 line-clamp-3 text-xs leading-relaxed sm:text-sm">
                    {alert.excerpt}
                  </p>
                </div>

                {(districts.length > 0 || targets.length > 0 || tactics.length > 0) && (
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {districts.map((d) => (
                      <span key={d} className="rounded bg-[#0f4c5c]/12 px-2 py-0.5 font-bold text-[#0f4c5c] dark:bg-[#4fb3bf]/20 dark:text-[#4fb3bf]">
                        {getDistrictLabel(d, locale)}
                      </span>
                    ))}
                    {targets.slice(0, 5).map((t) => (
                      <span key={t} className="surface-subtle rounded px-2 py-0.5 font-medium">
                        {t}
                      </span>
                    ))}
                    {tactics.map((tk) => {
                      const tm = getTacticMeta(tk);
                      return tm ? (
                        <span key={tk} className="rounded bg-amber-600/15 px-2 py-0.5 font-semibold text-amber-900 dark:text-amber-200">
                          {locale === "bn" ? tm.labelBn : tm.labelEn}
                        </span>
                      ) : null;
                    })}
                  </div>
                )}

                {reasons.length > 0 && (
                  <ul className="text-muted list-disc space-y-0.5 pl-5 text-xs">
                    {reasons.slice(0, 3).map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3 text-xs">
                  <div className="text-muted flex flex-wrap items-center gap-3">
                    <span><strong>Source:</strong> {alert.sourceLabel}</span>
                    {channels.length > 0 && (
                      <span className="font-mono text-[11px]">Sent: {channels.join(", ")}</span>
                    )}
                    {alert.url && (
                      <a
                        href={safeHref(alert.url)}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="brand-text inline-flex items-center gap-1 font-bold hover:underline"
                      >
                        <span>Open Link</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onAction(alert.id, "promote_triage")}
                      className="brand-bg inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold"
                    >
                      <Send className="h-3 w-3" />
                      {locale === "bn" ? "ট্রায়াজে নিন" : "To Triage"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenInComposer(alert)}
                      className="surface-subtle inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold"
                    >
                      <FilePlus2 className="h-3 w-3" />
                      {locale === "bn" ? "কম্পোজারে খুলুন" : "Draft Check"}
                    </button>
                    {alert.status !== "reviewing" && alert.status !== "dismissed" && (
                      <button
                        type="button"
                        onClick={() => onAction(alert.id, "mark_reviewing")}
                        className="surface-subtle inline-flex min-h-8 items-center rounded-lg px-2.5 py-1 text-xs font-semibold"
                      >
                        {locale === "bn" ? "পর্যালোচনা" : "Reviewing"}
                      </button>
                    )}
                    {alert.status !== "dismissed" && (
                      <button
                        type="button"
                        onClick={() => onAction(alert.id, "dismiss")}
                        className="text-muted inline-flex min-h-8 items-center rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-semibold hover:text-red-600"
                      >
                        {locale === "bn" ? "বাতিল" : "Dismiss"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDelete(alert.id)}
                      aria-label={locale === "bn" ? `ট্র্যাশে পাঠান: ${alert.title}` : `Move alert to trash: ${alert.title}`}
                      title={locale === "bn" ? "ট্র্যাশে পাঠান" : "Move to Trash"}
                      className="text-muted inline-flex h-8 w-8 items-center justify-center rounded-lg hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
