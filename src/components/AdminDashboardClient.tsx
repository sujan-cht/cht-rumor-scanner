"use client";

import { useCallback, useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import {
  BellRing,
  ExternalLink,
  FileCheck2,
  Inbox,
  KeyRound,
  LogOut,
  Plus,
  Radio,
  Rss,
  ScrollText,
  ShieldAlert,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { AdminAlertsPanel } from "./AdminAlertsPanel";
import { AdminAutomationPanel } from "./AdminAutomationPanel";
import { useLanguage } from "./LanguageProvider";
import {
  DISORDER_TYPES,
  DISTRICTS,
  FIRST_DRAFT_7_TYPES,
  MANIPULATION_TACTICS,
  MEDIA_TYPES,
  RISK_CATEGORIES,
  TRIAGE_STATUSES,
  VERDICTS,
  VERDICT_KEYS,
  getDistrictLabel,
} from "@/lib/constants";
import { auth, googleProvider } from "@/lib/firebase";
import { formatBilingualDateTime } from "@/lib/i18n";
import { computeBrowserDHash } from "@/lib/phash";
import { safeHref } from "@/lib/sanitize";
import type { AdminAlertRecord } from "@/lib/types";

interface UserInfo {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface TriageRow {
  id: string;
  trackingCode: string;
  sourceType: string;
  claimText: string;
  suspectUrl: string | null;
  district: string;
  platform: string;
  attachmentPath: string | null;
  attachmentSha256: string | null;
  status: string;
  reviewNote: string | null;
  riskScore?: number;
  alertLevel?: string;
  disorderType?: string;
  createdAt: string;
}

interface FeedSourceRow {
  id: string;
  name: string;
  feedType: string;
  url: string;
  lastStatus: string | null;
}

interface RiskKeywordRow {
  id: string;
  term: string;
  category: string;
  severity: string;
  language: string;
}

interface AuditLogRow {
  id: string;
  userEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  detailsJson: string;
  createdAt: string;
}

interface ChannelStatus {
  firestore: boolean;
  telegram: boolean;
  webhook: boolean;
  email: boolean;
  ingestSecretConfigured: boolean;
  cronSecretConfigured: boolean;
}

type AdminTab = "alerts" | "triage" | "composer" | "sources" | "keywords" | "automation" | "audit";

export function AdminDashboardClient({
  initialTab = "alerts",
}: {
  initialTab?: string;
} = {}) {
  const { locale } = useLanguage();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [user, setUser] = useState<UserInfo | null>(null);

  // Sign-In state
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [popupFallback, setPopupFallback] = useState(false);
  const standaloneHref = useSyncExternalStore(
    () => () => {},
    () => {
      const u = new URL(window.location.href);
      if (u.hostname === "127.0.0.1") u.hostname = "localhost";
      return u.toString();
    },
    () => ""
  );
  const isEmbedded = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    },
    () => false
  );
  const showBrowserFallback = isEmbedded || popupFallback;

  // Dashboard state
  const validInitialTab: AdminTab = ["alerts", "triage", "composer", "sources", "keywords", "automation", "audit"].includes(initialTab)
    ? (initialTab as AdminTab)
    : "alerts";
  const [tab, setTab] = useState<AdminTab>(validInitialTab);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [alerts, setAlerts] = useState<AdminAlertRecord[]>([]);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [channels, setChannels] = useState<ChannelStatus | null>(null);
  const [siteUrl, setSiteUrl] = useState("");
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const [triage, setTriage] = useState<TriageRow[]>([]);
  const [sources, setSources] = useState<FeedSourceRow[]>([]);
  const [keywords, setKeywords] = useState<RiskKeywordRow[]>([]);
  const [audits, setAudits] = useState<AuditLogRow[]>([]);

  // Composer state
  const [slug, setSlug] = useState("");
  const [titleBn, setTitleBn] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [summaryBn, setSummaryBn] = useState("");
  const [summaryEn, setSummaryEn] = useState("");
  const [truthLeadBn, setTruthLeadBn] = useState("");
  const [truthLeadEn, setTruthLeadEn] = useState("");
  const [disorderType, setDisorderType] = useState("");
  const [sevenType, setSevenType] = useState("");
  const [selectedTactics, setSelectedTactics] = useState<string[]>([]);
  const [verdict, setVerdict] = useState("DISPUTED_UNVERIFIED");
  const [district, setDistrict] = useState("rangamati");
  const [mediaType, setMediaType] = useState("photocard");
  const [claimedBn, setClaimedBn] = useState("");
  const [claimedEn, setClaimedEn] = useState("");
  const [evidenceBn, setEvidenceBn] = useState("");
  const [evidenceEn, setEvidenceEn] = useState("");
  const [competingBn, setCompetingBn] = useState("");
  const [competingEn, setCompetingEn] = useState("");
  const [status, setStatus] = useState<"draft" | "needs_review" | "published">("draft");
  const [evFile, setEvFile] = useState<File | null>(null);

  // New RSS source
  const [newFeedName, setNewFeedName] = useState("");
  const [newFeedUrl, setNewFeedUrl] = useState("");
  const [newFeedType, setNewFeedType] = useState<"rss" | "atom" | "gdelt">("rss");

  // New Risk keyword
  const [newKwTerm, setNewKwTerm] = useState("");
  const [newKwCategory, setNewKwCategory] = useState("slur_dehumanizing");
  const [newKwSeverity, setNewKwSeverity] = useState("high");

  const getAuthHeaders = useCallback(
    async (extra?: Record<string, string>): Promise<Record<string, string>> => {
      const current = auth.currentUser || fbUser;
      if (!current) throw new Error("Please sign in with Google first.");
      const idToken = await current.getIdToken();
      return {
        Authorization: `Bearer ${idToken}`,
        ...extra,
      };
    },
    [fbUser]
  );

  const loadAllData = useCallback(async (activeUser: User) => {
    const idToken = await activeUser.getIdToken();
    const headers = { Authorization: `Bearer ${idToken}` };
    const [al, ch, tr, sr, kw, au] = await Promise.all([
      fetch("/api/admin/alerts", { headers }).then((r) => (r.ok ? r.json() : { items: [], counts: { unread: 0 } })),
      fetch("/api/admin/alerts/test", { headers }).then((r) => (r.ok ? r.json() : { channels: null, siteUrl: "" })),
      fetch("/api/triage", { headers }).then((r) => (r.ok ? r.json() : { items: [] })),
      fetch("/api/admin/sources", { headers }).then((r) => (r.ok ? r.json() : { items: [] })),
      fetch("/api/admin/keywords", { headers }).then((r) => (r.ok ? r.json() : { items: [] })),
      fetch("/api/admin/audit", { headers }).then((r) => (r.ok ? r.json() : { items: [] })),
    ]);
    setAlerts(al.items || []);
    setUnreadAlerts(al.counts?.unread || 0);
    setChannels(ch.channels || null);
    setSiteUrl(ch.siteUrl || "");
    setTriage(tr.items || []);
    setSources(sr.items || []);
    setKeywords(kw.items || []);
    setAudits(au.items || []);
  }, []);

  useEffect(() => {
    const currentUrl = new URL(window.location.href);
    if (currentUrl.hostname === "127.0.0.1") {
      currentUrl.hostname = "localhost";
      window.location.replace(currentUrl.toString());
      return;
    }

    const unsub = onAuthStateChanged(auth, async (nextFbUser) => {
      setFbUser(nextFbUser);
      if (!nextFbUser) {
        setUser(null);
        setCheckingAuth(false);
        return;
      }
      try {
        const idToken = await nextFbUser.getIdToken();
        const res = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        const data = await res.json();
        if (data.authenticated && data.user) {
          setUser(data.user);
          setLoginError(null);
          await loadAllData(nextFbUser);
        } else {
          setUser(null);
          setLoginError(
            locale === "bn"
              ? `${nextFbUser.email || "এই অ্যাকাউন্ট"} সম্পাদকীয় অ্যাডমিন হিসেবে অনুমোদিত নয়। অনুগ্রহ করে অনুমোদিত Google অ্যাকাউন্ট দিয়ে সাইন ইন করুন।`
              : `${nextFbUser.email || "This account"} is not authorized as an editorial administrator.`
          );
        }
      } catch {
        setUser(null);
        setLoginError("Could not verify editorial session.");
      } finally {
        setCheckingAuth(false);
      }
    });

    return () => unsub();
  }, [loadAllData, locale]);

  // Poll every 60s for new auto-alerts while admin console is open
  useEffect(() => {
    if (!user || !fbUser) return;
    const timer = setInterval(async () => {
      try {
        const idToken = await fbUser.getIdToken();
        const res = await fetch("/api/admin/alerts", {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        const nextUnread = Number(data.counts?.unread || 0);
        if (
          notificationsEnabled &&
          nextUnread > unreadAlerts &&
          typeof Notification !== "undefined" &&
          Notification.permission === "granted"
        ) {
          new Notification("CHT Rumor Scanner Alert", {
            body: `${nextUnread} unread alert(s) awaiting human verification.`,
            icon: "/icons/icon-192.png",
          });
        }
        setAlerts(data.items || []);
        setUnreadAlerts(nextUnread);
      } catch {
        // ignore transient poll failures
      }
    }, 60_000);
    return () => clearInterval(timer);
  }, [user, fbUser, notificationsEnabled, unreadAlerts]);

  const handleToggleNotifications = async () => {
    if (typeof Notification === "undefined") {
      setErrorMsg("Browser notifications are not supported on this device.");
      return;
    }
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      setNotificationsEnabled(true);
      setFeedback("Desktop/browser alert pop-ups enabled.");
    } else {
      setErrorMsg("Notification permission denied by browser settings.");
    }
  };

  const handleAlertAction = async (
    id: string | undefined,
    action: "mark_read" | "mark_reviewing" | "dismiss" | "promote_triage" | "mark_all_read"
  ) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/admin/alerts", {
        method: "PATCH",
        headers,
        body: JSON.stringify({ id, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Alert update failed.");
        return;
      }
      setFeedback(
        action === "promote_triage"
          ? `Promoted to Triage Queue (${data.trackingCode}).`
          : action === "mark_all_read"
          ? `Marked ${data.updated} alerts as read.`
          : `Alert updated → ${data.status || action}`
      );
      if (auth.currentUser) await loadAllData(auth.currentUser);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Alert update failed.");
    }
  };

  const handleDeleteAlert = async (id: string) => {
    try {
      const headers = await getAuthHeaders();
      await fetch(`/api/admin/alerts?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers,
      });
      if (auth.currentUser) await loadAllData(auth.currentUser);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete alert.");
    }
  };

  const handleSendTestAlert = async (): Promise<string> => {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/admin/alerts/test", { method: "POST", headers });
      const data = await res.json();
      if (!res.ok) return `Error: ${data.error || "Test failed"}`;
      const d = data.result?.delivered || {};
      const sent = Object.entries(d)
        .filter(([, ok]) => Boolean(ok))
        .map(([k]) => k)
        .join(", ");
      if (auth.currentUser) await loadAllData(auth.currentUser);
      return `Test alert created! Delivered via: ${sent || "firestore"}`;
    } catch (err) {
      return `Error: ${err instanceof Error ? err.message : "Test failed"}`;
    }
  };

  const handleOpenAlertInComposer = (alert: AdminAlertRecord) => {
    const cleanSlug =
      alert.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 48) || `cht-check-${Date.now().toString(36)}`;
    let districts: string[] = [];
    let tactics: string[] = [];
    try {
      districts = JSON.parse(alert.districtsJson || "[]") as string[];
      tactics = JSON.parse(alert.manipulationTacticsJson || "[]") as string[];
    } catch {
      districts = [];
    }
    setSlug(`${cleanSlug}-${Math.random().toString(36).slice(2, 6)}`);
    setTitleBn(alert.title);
    setTitleEn(alert.title);
    setSummaryBn(alert.excerpt.slice(0, 300));
    setSummaryEn(alert.excerpt.slice(0, 300));
    setClaimedBn(alert.excerpt);
    setClaimedEn(alert.excerpt);
    setDistrict(districts[0] || "all_cht");
    if (alert.disorderType && alert.disorderType !== "none") {
      setDisorderType(alert.disorderType);
    }
    setSelectedTactics(tactics);
    setVerdict("DISPUTED_UNVERIFIED");
    setStatus("draft");
    setTab("composer");
    setFeedback("Loaded alert details into Fact-Check Composer (human verification required).");
  };

  const handleGoogleSignIn = async () => {
    const currentUrl = new URL(window.location.href);
    if (currentUrl.hostname === "127.0.0.1") {
      currentUrl.hostname = "localhost";
      window.location.replace(currentUrl.toString());
      return;
    }
    setLoginError(null);
    setLoggingIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      if (
        code === "auth/popup-blocked" ||
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request" ||
        code === "auth/unauthorized-domain"
      ) {
        setPopupFallback(true);
      }
      setLoginError(
        err instanceof Error
          ? err.message
          : locale === "bn"
          ? "Google সাইন-ইন সম্পন্ন করা যায়নি।"
          : "Google sign-in could not be completed."
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setFbUser(null);
    setAlerts([]);
    setUnreadAlerts(0);
    setTriage([]);
    setSources([]);
    setKeywords([]);
    setAudits([]);
  };

  const updateTriageStatus = async (id: string, nextStatus: string) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`/api/triage/${id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        setErrorMsg("Failed to update triage status.");
        return;
      }
      setFeedback(`Updated status → ${nextStatus}`);
      if (auth.currentUser) await loadAllData(auth.currentUser);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update triage status.");
    }
  };

  const handleCreateFactCheck = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/fact-checks", {
        method: "POST",
        headers,
        body: JSON.stringify({
          slug,
          titleBn,
          titleEn,
          summaryBn,
          summaryEn,
          verdict,
          district,
          mediaType,
          platforms: ["facebook"],
          topicTags: [district],
          claimedTextBn: claimedBn,
          claimedTextEn: claimedEn,
          factEvidenceBn: evidenceBn,
          factEvidenceEn: evidenceEn,
          competingPerspectivesBn: competingBn,
          competingPerspectivesEn: competingEn,
          truthLeadBn,
          truthLeadEn,
          disorderType,
          sevenType,
          manipulationTactics: selectedTactics,
          status,
          isFeatured: false,
          isTrending: false,
          isDemoTemplate: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not create Fact-Check.");
        return;
      }

      if (evFile && data.id) {
        const fd = new FormData();
        fd.append("file", evFile);
        fd.append("factCheckId", data.id);
        fd.append("labelBn", "সম্পাদকীয় প্রমাণ");
        fd.append("labelEn", "Editorial Evidence");
        fd.append("isRedacted", "true");
        try {
          const bitmap = await createImageBitmap(evFile);
          const dHash = await computeBrowserDHash(bitmap);
          bitmap.close();
          fd.append("phash", dHash);
        } catch {
          // Proceed without dHash if bitmap decoding fails
        }
        const uploadHeaders = await getAuthHeaders();
        await fetch("/api/evidence/upload", {
          method: "POST",
          headers: uploadHeaders,
          body: fd,
        });
      }

      setFeedback(`Saved Fact-Check: ${data.slug} (${status})`);
      setSlug("");
      setTitleBn("");
      setTitleEn("");
      setSummaryBn("");
      setSummaryEn("");
      setClaimedBn("");
      setClaimedEn("");
      setEvidenceBn("");
      setEvidenceEn("");
      setCompetingBn("");
      setCompetingEn("");
      setTruthLeadBn("");
      setTruthLeadEn("");
      setDisorderType("");
      setSevenType("");
      setSelectedTactics([]);
      setEvFile(null);
      if (auth.currentUser) await loadAllData(auth.currentUser);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not create Fact-Check.");
    }
  };

  const handleAddFeedSource = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/admin/sources", {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: newFeedName,
          url: newFeedUrl,
          feedType: newFeedType,
          language: "mixed",
          districtFocus: "all_cht",
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to add feed source.");
        return;
      }
      setNewFeedName("");
      setNewFeedUrl("");
      setFeedback("Added feed source to watchlist.");
      if (auth.currentUser) await loadAllData(auth.currentUser);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to add feed source.");
    }
  };

  const handleDeleteSource = async (id: string) => {
    try {
      const headers = await getAuthHeaders();
      await fetch(`/api/admin/sources?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers,
      });
      if (auth.currentUser) await loadAllData(auth.currentUser);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete source.");
    }
  };

  const handleAddKeyword = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/admin/keywords", {
        method: "POST",
        headers,
        body: JSON.stringify({
          term: newKwTerm,
          category: newKwCategory,
          severity: newKwSeverity,
          language: /[\u0980-\u09FF]/.test(newKwTerm) ? "bn" : "en",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to add keyword.");
        return;
      }
      setNewKwTerm("");
      setFeedback("Added risk keyword to lexicon.");
      if (auth.currentUser) await loadAllData(auth.currentUser);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to add keyword.");
    }
  };

  const handleDeleteKeyword = async (id: string) => {
    try {
      const headers = await getAuthHeaders();
      await fetch(`/api/admin/keywords?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers,
      });
      if (auth.currentUser) await loadAllData(auth.currentUser);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete keyword.");
    }
  };

  if (checkingAuth) {
    return (
      <div className="surface-card rounded-xl p-8 text-sm">
        {locale === "bn" ? "সম্পাদকীয় সেশন যাচাই হচ্ছে..." : "Checking editorial session..."}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md">
        <div className="surface-card space-y-5 rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0f4c5c] text-white">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold">
                {locale === "bn" ? "সম্পাদকীয় লগইন" : "Editorial Desk Sign-In"}
              </h2>
              <p className="text-muted text-xs">
                {locale === "bn"
                  ? "কেবল অনুমোদিত সম্পাদকীয় Google অ্যাকাউন্টের জন্য সংরক্ষিত"
                  : "Restricted to authorized editorial Google accounts"}
              </p>
            </div>
          </div>

          {loginError && (
            <div role="alert" className="rounded border border-red-700/40 bg-red-500/10 px-3 py-2 text-xs text-red-800 dark:text-red-300">
              {loginError}
            </div>
          )}

          <button
            type="button"
            disabled={loggingIn}
            onClick={handleGoogleSignIn}
            className="brand-bg inline-flex w-full items-center justify-center gap-2 rounded-md py-2.5 text-sm font-bold hover:opacity-90 disabled:opacity-60"
          >
            {loggingIn
              ? locale === "bn"
                ? "সাইন ইন হচ্ছে..."
                : "Signing in..."
              : locale === "bn"
              ? "Google দিয়ে সাইন ইন করুন"
              : "Sign in with Google"}
          </button>

          {fbUser && (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full rounded-md border border-[var(--border-subtle)] py-2 text-xs font-semibold hover:border-red-600 hover:text-red-700"
            >
              {locale === "bn" ? "ভিন্ন অ্যাকাউন্টে পরিবর্তন করুন" : "Switch Google Account"}
            </button>
          )}

          {showBrowserFallback && standaloneHref && (
            <div className="surface-subtle space-y-2 rounded-lg p-3 text-xs">
              <p className="text-muted">
                {locale === "bn"
                  ? "এমবেডেড প্রিভিউতে পপআপ ব্লক হলে নতুন ব্রাউজার ট্যাবে খুলে সাইন ইন করুন।"
                  : "If sign-in popups are blocked inside an embedded preview, open this page directly in your browser."}
              </p>
              <a
                href={standaloneHref}
                target="_blank"
                rel="noopener noreferrer"
                className="brand-text inline-flex items-center gap-1 font-bold hover:underline"
              >
                <span>Open in Browser to Sign In</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Editor Strip */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-xl px-5 py-3.5 text-sm">
        <div>
          <span className="font-bold">{user.name}</span>{" "}
          <span className="text-muted font-mono text-xs">({user.email} • {user.role})</span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold hover:border-red-600 hover:text-red-700"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="scrollbar-none flex overflow-x-auto border-b border-[var(--border-subtle)]">
        {[
          { id: "alerts" as const, icon: BellRing, label: `Auto-Alerts (${alerts.length})`, badge: unreadAlerts },
          { id: "triage" as const, icon: Inbox, label: `Triage Queue (${triage.length})`, badge: 0 },
          { id: "composer" as const, icon: FileCheck2, label: "Fact-Check Composer", badge: 0 },
          { id: "sources" as const, icon: Rss, label: `RSS Watchlist (${sources.length})`, badge: 0 },
          { id: "keywords" as const, icon: ShieldAlert, label: `Risk Lexicon (${keywords.length})`, badge: 0 },
          { id: "automation" as const, icon: Radio, label: "Automation & Setup", badge: 0 },
          { id: "audit" as const, icon: ScrollText, label: `Audit Log (${audits.length})`, badge: 0 },
        ].map((tItem) => {
          const Icon = tItem.icon;
          const active = tab === tItem.id;
          return (
            <button
              key={tItem.id}
              type="button"
              onClick={() => setTab(tItem.id)}
              className={`relative inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap px-4 py-3 text-xs font-bold sm:text-sm ${
                active ? "brand-text" : "text-muted hover:text-[var(--ink-primary)]"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tItem.label}</span>
              {tItem.badge > 0 && (
                <span className="rounded-full bg-red-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {tItem.badge}
                </span>
              )}
              {active && <span className="absolute inset-x-0 bottom-0 border-b-[3px] border-[var(--brand-primary)]" />}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div role="status" className="rounded-lg border border-emerald-700/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-800 dark:text-emerald-300">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="rounded-lg border border-red-700/40 bg-red-500/10 px-4 py-2.5 text-sm text-red-800 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Auto-Alerts Inbox */}
      {tab === "alerts" && (
        <AdminAlertsPanel
          alerts={alerts}
          unreadCount={unreadAlerts}
          onRefresh={() => {
            if (auth.currentUser) void loadAllData(auth.currentUser);
          }}
          onAction={handleAlertAction}
          onDelete={handleDeleteAlert}
          onOpenInComposer={handleOpenAlertInComposer}
          notificationsEnabled={notificationsEnabled}
          onToggleNotifications={handleToggleNotifications}
        />
      )}

      {/* Triage Queue */}
      {tab === "triage" && (
        <div className="space-y-3">
          {triage.length === 0 ? (
            <p className="surface-card text-muted rounded-xl p-8 text-center text-sm">No submissions in queue.</p>
          ) : (
            triage.map((row) => (
              <div key={row.id} className="surface-card space-y-2 rounded-xl p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-[#0f4c5c] px-2 py-0.5 font-mono font-bold text-white">
                      {row.trackingCode}
                    </span>
                    <span className="surface-subtle rounded px-2 py-0.5 font-semibold uppercase">
                      {row.sourceType}
                    </span>
                    <span className="text-muted">
                      {getDistrictLabel(row.district, locale)} • {row.platform} • {formatBilingualDateTime(row.createdAt, locale)}
                    </span>
                  </div>
                  <select
                    aria-label={`Status for ${row.trackingCode}`}
                    value={row.status}
                    onChange={(e) => updateTriageStatus(row.id, e.target.value)}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 py-1 text-xs font-semibold"
                  >
                    {TRIAGE_STATUSES.map((s) => (
                      <option key={s.key} value={s.key}>
                        {locale === "bn" ? s.labelBn : s.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="leading-relaxed">{row.claimText}</p>
                {row.attachmentPath && row.attachmentPath.startsWith("data:image/") && (
                  <div className="pt-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={row.attachmentPath}
                      alt={`Screenshot for ${row.trackingCode}`}
                      className="max-h-40 rounded border border-[var(--border-subtle)] object-contain"
                    />
                  </div>
                )}
                <div className="text-muted flex flex-wrap gap-4 text-xs">
                  {row.suspectUrl && (
                    <a
                      href={safeHref(row.suspectUrl)}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="brand-text break-all hover:underline"
                    >
                      URL: {row.suspectUrl}
                    </a>
                  )}
                  {row.attachmentPath && !row.attachmentPath.startsWith("data:image/") && (
                    <a
                      href={safeHref(row.attachmentPath)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="brand-text font-bold hover:underline"
                    >
                      View Private Screenshot
                    </a>
                  )}
                  {row.attachmentSha256 && <span className="font-mono">SHA-256: {row.attachmentSha256.slice(0, 16)}…</span>}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Composer */}
      {tab === "composer" && (
        <form onSubmit={handleCreateFactCheck} className="surface-card space-y-4 rounded-xl p-6 text-sm">
          <h2 className="font-display text-xl font-bold">New Fact-Check Entry (Human Review Required)</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold">Slug (lowercase-hyphens) *</label>
              <input required pattern="[a-z0-9-]+" value={slug} onChange={(e) => setSlug(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2" placeholder="rangamati-notice-check-2026" />
            </div>
            <div>
              <label className="block text-xs font-bold">Verdict *</label>
              <select value={verdict} onChange={(e) => setVerdict(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2">
                {VERDICT_KEYS.map((k) => (
                  <option key={k} value={k}>{VERDICTS[k].labelEn} ({VERDICTS[k].labelBn})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold">Headline (Bangla) *</label>
              <input required value={titleBn} onChange={(e) => setTitleBn(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold">Headline (English) *</label>
              <input required value={titleEn} onChange={(e) => setTitleEn(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold">District *</label>
              <select value={district} onChange={(e) => setDistrict(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2">
                {DISTRICTS.map((d) => <option key={d.key} value={d.key}>{d.labelEn}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold">Media Type *</label>
              <select value={mediaType} onChange={(e) => setMediaType(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2">
                {MEDIA_TYPES.map((m) => <option key={m.key} value={m.key}>{m.labelEn}</option>)}
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold">Summary (Bangla) *</label>
              <textarea required rows={2} value={summaryBn} onChange={(e) => setSummaryBn(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold">Summary (English) *</label>
              <textarea required rows={2} value={summaryEn} onChange={(e) => setSummaryEn(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold">What is Claimed (Bangla) *</label>
              <textarea required rows={3} value={claimedBn} onChange={(e) => setClaimedBn(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold">What is Claimed (English) *</label>
              <textarea required rows={3} value={claimedEn} onChange={(e) => setClaimedEn(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold">Fact / Evidence (Bangla) *</label>
              <textarea required rows={4} value={evidenceBn} onChange={(e) => setEvidenceBn(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold">Fact / Evidence (English) *</label>
              <textarea required rows={4} value={evidenceEn} onChange={(e) => setEvidenceEn(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold">Competing Perspectives (Bangla, optional)</label>
              <textarea rows={2} value={competingBn} onChange={(e) => setCompetingBn(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold">Competing Perspectives (English, optional)</label>
              <textarea rows={2} value={competingEn} onChange={(e) => setCompetingEn(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold">Truth Sandwich Lead Fact (Bangla, optional)</label>
              <textarea rows={2} value={truthLeadBn} onChange={(e) => setTruthLeadBn(e.target.value)} placeholder="প্রথমে মূল সত্য সংক্ষেপে লিখুন..." className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold">Truth Sandwich Lead Fact (English, optional)</label>
              <textarea rows={2} value={truthLeadEn} onChange={(e) => setTruthLeadEn(e.target.value)} placeholder="Lead with the verified fact first..." className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2" />
            </div>
          </div>

          <div className="grid gap-4 rounded-xl bg-[var(--bg-subtle)] p-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold">Information Disorder Type</label>
              <select value={disorderType} onChange={(e) => setDisorderType(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs">
                <option value="">None / Unclassified</option>
                {DISORDER_TYPES.map((d) => (
                  <option key={d.key} value={d.key}>{d.labelEn} ({d.labelBn})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold">First Draft 7-Type Category</label>
              <select value={sevenType} onChange={(e) => setSevenType(e.target.value)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs">
                <option value="">None / Unclassified</option>
                {FIRST_DRAFT_7_TYPES.map((f) => (
                  <option key={f.key} value={f.key}>{f.labelEn}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <span className="block text-xs font-bold">Manipulation Tactics Exposed</span>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {MANIPULATION_TACTICS.map((tk) => {
                  const checked = selectedTactics.includes(tk.key);
                  return (
                    <label key={tk.key} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-semibold">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedTactics((prev) =>
                            checked ? prev.filter((x) => x !== tk.key) : [...prev, tk.key]
                          )
                        }
                      />
                      <span>{tk.labelEn}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-4">
            <label className="surface-subtle inline-flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold">
              <UploadCloud className="h-4 w-4" aria-hidden="true" />
              <span>Attach Evidence Image (auto SHA-256 + dHash)</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setEvFile(e.target.files?.[0] ?? null)} />
            </label>
            {evFile && <span className="text-muted text-xs font-mono">{evFile.name}</span>}
            <select value={status} onChange={(e) => setStatus(e.target.value as "draft" | "needs_review" | "published")} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs font-bold">
              <option value="draft">Save as Draft</option>
              <option value="needs_review">Needs Second Review</option>
              <option value="published">Publish Immediately</option>
            </select>
            <button type="submit" className="brand-bg inline-flex items-center gap-1.5 rounded-md px-5 py-2 text-sm font-bold">
              <Plus className="h-4 w-4" aria-hidden="true" /> Save Fact-Check
            </button>
          </div>
        </form>
      )}

      {/* RSS Watchlist */}
      {tab === "sources" && (
        <div className="space-y-4">
          <form onSubmit={handleAddFeedSource} className="surface-card grid gap-3 rounded-xl p-5 sm:grid-cols-12">
            <input required placeholder="Feed Name" value={newFeedName} onChange={(e) => setNewFeedName(e.target.value)} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm sm:col-span-4" />
            <input required type="url" placeholder="https://..." value={newFeedUrl} onChange={(e) => setNewFeedUrl(e.target.value)} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm sm:col-span-5" />
            <select value={newFeedType} onChange={(e) => setNewFeedType(e.target.value as "rss" | "atom" | "gdelt")} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2 py-2 text-sm sm:col-span-1">
              <option value="rss">RSS</option>
              <option value="atom">Atom</option>
              <option value="gdelt">GDELT</option>
            </select>
            <button type="submit" className="brand-bg rounded-md px-3 py-2 text-xs font-bold sm:col-span-2">Add Feed</button>
          </form>
          <div className="space-y-2">
            {sources.map((s) => (
              <div key={s.id} className="surface-card flex flex-wrap items-center justify-between gap-2 rounded-lg px-4 py-3 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{s.name} <span className="text-muted font-mono uppercase">[{s.feedType}]</span></p>
                  <p className="text-muted truncate font-mono">{s.url}</p>
                </div>
                <div className="flex items-center gap-3">
                  {s.lastStatus && <span className="font-mono">{s.lastStatus}</span>}
                  <button type="button" onClick={() => handleDeleteSource(s.id)} aria-label={`Delete ${s.name}`} className="text-muted hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Risk Lexicon */}
      {tab === "keywords" && (
        <div className="space-y-4">
          <form onSubmit={handleAddKeyword} className="surface-card grid gap-3 rounded-xl p-5 sm:grid-cols-12">
            <input required placeholder="Keyword / Phrase (BN or EN)" value={newKwTerm} onChange={(e) => setNewKwTerm(e.target.value)} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm sm:col-span-4" />
            <select value={newKwCategory} onChange={(e) => setNewKwCategory(e.target.value)} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2 py-2 text-sm sm:col-span-4">
              {RISK_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.labelEn}</option>)}
            </select>
            <select value={newKwSeverity} onChange={(e) => setNewKwSeverity(e.target.value)} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2 py-2 text-sm sm:col-span-2">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <button type="submit" className="brand-bg rounded-md px-3 py-2 text-xs font-bold sm:col-span-2">Add Term</button>
          </form>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {keywords.map((k) => (
              <div key={k.id} className="surface-card flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-xs">
                <div>
                  <p className="font-bold">{k.term}</p>
                  <p className="text-muted font-mono">{k.category} • {k.severity}</p>
                </div>
                <button type="button" onClick={() => handleDeleteKeyword(k.id)} aria-label={`Delete ${k.term}`} className="text-muted hover:text-red-600">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Automation & Channel Setup */}
      {tab === "automation" && (
        <AdminAutomationPanel
          channels={channels}
          siteUrl={siteUrl}
          onSendTestAlert={handleSendTestAlert}
        />
      )}

      {/* Audit Log */}
      {tab === "audit" && (
        <div className="surface-card table-scroll rounded-xl p-4" tabIndex={0}>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] uppercase">
                <th scope="col" className="py-2 pr-3">Timestamp</th>
                <th scope="col" className="py-2 pr-3">User</th>
                <th scope="col" className="py-2 pr-3">Action</th>
                <th scope="col" className="py-2 pr-3">Entity</th>
                <th scope="col" className="py-2">Details</th>
              </tr>
            </thead>
            <tbody>
              {audits.map((a) => (
                <tr key={a.id} className="border-b border-[var(--border-subtle)]/50">
                  <td className="py-2 pr-3 font-mono whitespace-nowrap">{formatBilingualDateTime(a.createdAt, locale)}</td>
                  <td className="py-2 pr-3 font-mono">{a.userEmail}</td>
                  <td className="py-2 pr-3 font-bold">{a.action}</td>
                  <td className="py-2 pr-3 font-mono">{a.entityType}:{a.entityId.slice(0, 10)}</td>
                  <td className="text-muted py-2 font-mono text-[11px]">{a.detailsJson}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
