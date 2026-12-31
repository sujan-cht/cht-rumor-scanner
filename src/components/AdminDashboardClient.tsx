"use client";

import { useCallback, useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import {
  Archive,
  BellRing,
  ExternalLink,
  Eye,
  EyeOff,
  FileCheck2,
  FolderKanban,
  Inbox,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Plus,
  Radio,
  Rss,
  Save,
  ScrollText,
  ShieldAlert,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { AdminAlertsPanel } from "./AdminAlertsPanel";
import { AdminAutomationPanel } from "./AdminAutomationPanel";
import { AdminContentPanel } from "./AdminContentPanel";
import { AdminTrashPanel } from "./AdminTrashPanel";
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
import type {
  AdminAlertRecord,
  FactCheckRecord,
  FactFileRecord,
  TrashEntityType,
  TrashItemSummary,
} from "@/lib/types";

interface UserInfo {
  id: string;
  email: string;
  name: string;
  role: string;
  authMethod?: "password" | "firebase";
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

type AdminTab =
  | "alerts"
  | "triage"
  | "content"
  | "composer"
  | "trash"
  | "sources"
  | "keywords"
  | "automation"
  | "account"
  | "audit";

const VALID_TABS: AdminTab[] = [
  "alerts",
  "triage",
  "content",
  "composer",
  "trash",
  "sources",
  "keywords",
  "automation",
  "account",
  "audit",
];

function safeParseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const p = JSON.parse(raw);
    return Array.isArray(p) ? p.map(String) : [];
  } catch {
    return [];
  }
}

export function AdminDashboardClient({
  initialTab = "alerts",
}: {
  initialTab?: string;
} = {}) {
  const { locale } = useLanguage();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [user, setUser] = useState<UserInfo | null>(null);

  // Email/Password Sign-In state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [popupFallback, setPopupFallback] = useState(false);

  // Change Password / Account Security state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newAccountEmail, setNewAccountEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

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
  const validInitialTab: AdminTab = VALID_TABS.includes(initialTab as AdminTab)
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
  const [factChecks, setFactChecks] = useState<FactCheckRecord[]>([]);
  const [factFiles, setFactFiles] = useState<Array<FactFileRecord & { entryCount?: number }>>([]);
  const [trashItems, setTrashItems] = useState<TrashItemSummary[]>([]);
  const [sources, setSources] = useState<FeedSourceRow[]>([]);
  const [keywords, setKeywords] = useState<RiskKeywordRow[]>([]);
  const [audits, setAudits] = useState<AuditLogRow[]>([]);

  // Composer state (supports Create + Edit existing Fact-Check)
  const [editingId, setEditingId] = useState<string | null>(null);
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
      // If signed in via HttpOnly password session cookie, omit Bearer header
      if (user?.authMethod === "password") {
        return { ...extra };
      }
      const current = auth.currentUser || fbUser;
      if (current) {
        const idToken = await current.getIdToken();
        return {
          Authorization: `Bearer ${idToken}`,
          ...extra,
        };
      }
      return { ...extra };
    },
    [fbUser, user?.authMethod]
  );

  const loadAllData = useCallback(
    async (overrideUser?: UserInfo | null, activeFbUser?: User | null) => {
      const headers: Record<string, string> = {};
      const activeMode = overrideUser?.authMethod || user?.authMethod;
      if (activeMode !== "password") {
        const fb = activeFbUser || auth.currentUser || fbUser;
        if (fb) {
          const idToken = await fb.getIdToken();
          headers.Authorization = `Bearer ${idToken}`;
        }
      }
      const opts: RequestInit = { headers, credentials: "same-origin" };
      const [al, ch, tr, fc, ff, trash, sr, kw, au] = await Promise.all([
        fetch("/api/admin/alerts", opts).then((r) =>
          r.ok ? r.json() : { items: [], counts: { unread: 0 } }
        ),
        fetch("/api/admin/alerts/test", opts).then((r) =>
          r.ok ? r.json() : { channels: null, siteUrl: "" }
        ),
        fetch("/api/triage", opts).then((r) => (r.ok ? r.json() : { items: [] })),
        fetch("/api/fact-checks?includeDrafts=1&limit=100", opts).then((r) =>
          r.ok ? r.json() : { items: [] }
        ),
        fetch("/api/fact-files?includeDrafts=1", opts).then((r) =>
          r.ok ? r.json() : { items: [] }
        ),
        fetch("/api/admin/trash", opts).then((r) => (r.ok ? r.json() : { items: [] })),
        fetch("/api/admin/sources", opts).then((r) => (r.ok ? r.json() : { items: [] })),
        fetch("/api/admin/keywords", opts).then((r) => (r.ok ? r.json() : { items: [] })),
        fetch("/api/admin/audit", opts).then((r) => (r.ok ? r.json() : { items: [] })),
      ]);
      setAlerts(al.items || []);
      setUnreadAlerts(al.counts?.unread || 0);
      setChannels(ch.channels || null);
      setSiteUrl(ch.siteUrl || "");
      setTriage(tr.items || []);
      setFactChecks(fc.items || []);
      setFactFiles(ff.items || []);
      setTrashItems(trash.items || []);
      setSources(sr.items || []);
      setKeywords(kw.items || []);
      setAudits(au.items || []);
    },
    [fbUser, user?.authMethod]
  );

  // Check existing HttpOnly cookie session first, then Firebase auth listener
  useEffect(() => {
    const currentUrl = new URL(window.location.href);
    if (currentUrl.hostname === "127.0.0.1") {
      currentUrl.hostname = "localhost";
      window.location.replace(currentUrl.toString());
      return;
    }

    let cancelled = false;

    const init = async () => {
      try {
        const res = await fetch("/api/auth/me", { credentials: "same-origin" });
        const data = await res.json();
        if (!cancelled && data.authenticated && data.user) {
          setUser(data.user);
          setNewAccountEmail(data.user.email || "");
          await loadAllData(data.user, null);
          setCheckingAuth(false);
          return;
        }
      } catch {
        // fall through to Firebase check
      }

      const unsub = onAuthStateChanged(auth, async (nextFbUser) => {
        if (cancelled) return;
        setFbUser(nextFbUser);
        if (!nextFbUser) {
          setUser((prev) => (prev?.authMethod === "password" ? prev : null));
          setCheckingAuth(false);
          return;
        }
        try {
          const idToken = await nextFbUser.getIdToken();
          const res = await fetch("/api/auth/me", {
            headers: { Authorization: `Bearer ${idToken}` },
            credentials: "same-origin",
          });
          const data = await res.json();
          if (data.authenticated && data.user) {
            setUser(data.user);
            setNewAccountEmail(data.user.email || "");
            setLoginError(null);
            await loadAllData(data.user, nextFbUser);
          } else {
            setUser(null);
            setLoginError(
              locale === "bn"
                ? `${nextFbUser.email || "এই অ্যাকাউন্ট"} সম্পাদকীয় অ্যাডমিন হিসেবে অনুমোদিত নয়।`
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

      return unsub;
    };

    let unsubRef: (() => void) | undefined;
    void init().then((u) => {
      unsubRef = u;
    });

    return () => {
      cancelled = true;
      if (unsubRef) unsubRef();
    };
  }, [loadAllData, locale]);

  // Poll every 60s for new auto-alerts while admin console is open
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch("/api/admin/alerts", { headers, credentials: "same-origin" });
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
  }, [user, getAuthHeaders, notificationsEnabled, unreadAlerts]);

  const handlePasswordSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
        setNewAccountEmail(data.user.email || "");
        setLoginPassword("");
        setLoginError(null);
        await loadAllData(data.user, null);
        return;
      }

      if (data.code === "TRY_FIREBASE") {
        const cred = await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
        const idToken = await cred.user.getIdToken();
        const meRes = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${idToken}` },
          credentials: "same-origin",
        });
        const me = await meRes.json();
        if (me.authenticated && me.user) {
          setUser(me.user);
          setNewAccountEmail(me.user.email || "");
          setLoginPassword("");
          await loadAllData(me.user, cred.user);
          return;
        }
      }

      setLoginError(
        data.error ||
          (locale === "bn"
            ? "ইমেইল বা পাসওয়ার্ড সঠিক নয়।"
            : "Invalid email or password.")
      );
    } catch (err) {
      setLoginError(
        err instanceof Error
          ? err.message
          : locale === "bn"
          ? "লগইন সম্পন্ন করা যায়নি।"
          : "Sign-in failed."
      );
    } finally {
      setLoggingIn(false);
    }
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
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    } catch {
      // ignore
    }
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    setUser(null);
    setFbUser(null);
    setAlerts([]);
    setUnreadAlerts(0);
    setTriage([]);
    setFactChecks([]);
    setFactFiles([]);
    setTrashItems([]);
    setSources([]);
    setKeywords([]);
    setAudits([]);
  };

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
        credentials: "same-origin",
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
      await loadAllData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Alert update failed.");
    }
  };

  const handleMoveToTrash = async (
    entityType: TrashEntityType,
    id: string,
    label?: string
  ) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/admin/trash", {
        method: "POST",
        headers,
        credentials: "same-origin",
        body: JSON.stringify({ action: "trash", entityType, id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not move item to trash.");
        return;
      }
      setFeedback(
        locale === "bn"
          ? `ট্র্যাশে পাঠানো হয়েছে: ${label || id} (যে কোনো সময় ট্র্যাশ ট্যাব থেকে রিস্টোর করতে পারবেন)।`
          : `Moved to Trash: ${label || id} (restore anytime from the Trash tab).`
      );
      await loadAllData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to move item to trash.");
    }
  };

  const handleRestoreFromTrash = async (entityType: TrashEntityType, id: string) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/admin/trash", {
        method: "POST",
        headers,
        credentials: "same-origin",
        body: JSON.stringify({ action: "restore", entityType, id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not restore item.");
        return;
      }
      setFeedback(
        locale === "bn"
          ? `সফলভাবে রিস্টোর হয়েছে (স্ট্যাটাস: ${data.status})।`
          : `Restored successfully (status: ${data.status}).`
      );
      await loadAllData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to restore item.");
    }
  };

  const handlePermanentDelete = async (entityType: TrashEntityType, id: string) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/admin/trash", {
        method: "POST",
        headers,
        credentials: "same-origin",
        body: JSON.stringify({ action: "delete_permanent", entityType, id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not delete item.");
        return;
      }
      setFeedback(
        locale === "bn" ? "স্থায়ীভাবে মুছে ফেলা হয়েছে।" : "Permanently deleted."
      );
      await loadAllData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Permanent delete failed.");
    }
  };

  const handleEmptyTrash = async (entityType?: TrashEntityType) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/admin/trash", {
        method: "POST",
        headers,
        credentials: "same-origin",
        body: JSON.stringify({ action: "empty_trash", entityType }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not empty trash.");
        return;
      }
      setFeedback(
        locale === "bn"
          ? `ট্র্যাশ খালি করা হয়েছে (${data.deletedCount}টি আইটেম)।`
          : `Trash emptied (${data.deletedCount} item(s) permanently removed).`
      );
      await loadAllData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not empty trash.");
    }
  };

  const handleDeleteAlert = async (id: string) => {
    await handleMoveToTrash("admin_alert", id);
  };

  const handleSendTestAlert = async (): Promise<string> => {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/admin/alerts/test", {
        method: "POST",
        headers,
        credentials: "same-origin",
      });
      const data = await res.json();
      if (!res.ok) return `Error: ${data.error || "Test failed"}`;
      const d = data.result?.delivered || {};
      const sent = Object.entries(d)
        .filter(([, ok]) => Boolean(ok))
        .map(([k]) => k)
        .join(", ");
      await loadAllData();
      return `Test alert created! Delivered via: ${sent || "local_inbox"}`;
    } catch (err) {
      return `Error: ${err instanceof Error ? err.message : "Test failed"}`;
    }
  };

  const resetComposer = () => {
    setEditingId(null);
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
    setVerdict("DISPUTED_UNVERIFIED");
    setStatus("draft");
    setEvFile(null);
  };

  const handleOpenAlertInComposer = (alert: AdminAlertRecord) => {
    resetComposer();
    const cleanSlug =
      alert.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 48) || `cht-check-${Date.now().toString(36)}`;
    const districts = safeParseStringArray(alert.districtsJson);
    const tactics = safeParseStringArray(alert.manipulationTacticsJson);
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

  const handleEditFactCheck = (fc: FactCheckRecord) => {
    setEditingId(fc.id);
    setSlug(fc.slug);
    setTitleBn(fc.titleBn);
    setTitleEn(fc.titleEn);
    setSummaryBn(fc.summaryBn);
    setSummaryEn(fc.summaryEn);
    setVerdict(fc.verdict);
    setDistrict(fc.district);
    setMediaType(fc.mediaType);
    setClaimedBn(fc.claimedTextBn);
    setClaimedEn(fc.claimedTextEn);
    setEvidenceBn(fc.factEvidenceBn);
    setEvidenceEn(fc.factEvidenceEn);
    setCompetingBn(fc.competingPerspectivesBn || "");
    setCompetingEn(fc.competingPerspectivesEn || "");
    setTruthLeadBn(fc.truthLeadBn || "");
    setTruthLeadEn(fc.truthLeadEn || "");
    setDisorderType(fc.disorderType || "");
    setSevenType(fc.sevenType || "");
    setSelectedTactics(safeParseStringArray(fc.manipulationTacticsJson));
    setStatus(
      fc.status === "published" || fc.status === "needs_review" ? fc.status : "draft"
    );
    setTab("composer");
    setFeedback(
      locale === "bn"
        ? `সম্পাদনার জন্য লোড করা হয়েছে: ${fc.slug}`
        : `Loaded for editing: ${fc.slug}`
    );
  };

  const handleToggleFactCheckStatus = async (fc: FactCheckRecord) => {
    setErrorMsg(null);
    const nextStatus = fc.status === "published" ? "draft" : "published";
    const headers = await getAuthHeaders({ "Content-Type": "application/json" });
    const res = await fetch(`/api/fact-checks/${encodeURIComponent(fc.id)}`, {
      method: "PATCH",
      headers,
      credentials: "same-origin",
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      setErrorMsg("Failed to update fact-check status.");
      return;
    }
    setFeedback(`Updated ${fc.slug} → ${nextStatus}`);
    await loadAllData();
  };

  const handleToggleFactFileStatus = async (ff: FactFileRecord) => {
    setErrorMsg(null);
    const nextStatus = ff.status === "published" ? "draft" : "published";
    const headers = await getAuthHeaders({ "Content-Type": "application/json" });
    const res = await fetch(`/api/fact-files/${encodeURIComponent(ff.slug)}`, {
      method: "PATCH",
      headers,
      credentials: "same-origin",
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      setErrorMsg("Failed to update fact file status.");
      return;
    }
    setFeedback(`Updated ${ff.slug} → ${nextStatus}`);
    await loadAllData();
  };

  const updateTriageStatus = async (id: string, nextStatus: string) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`/api/triage/${id}`, {
        method: "PATCH",
        headers,
        credentials: "same-origin",
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        setErrorMsg("Failed to update triage status.");
        return;
      }
      setFeedback(`Updated status → ${nextStatus}`);
      await loadAllData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update triage status.");
    }
  };

  const handleSaveFactCheck = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const payload = {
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
      };

      const res = editingId
        ? await fetch(`/api/fact-checks/${encodeURIComponent(editingId)}`, {
            method: "PATCH",
            headers,
            credentials: "same-origin",
            body: JSON.stringify(payload),
          })
        : await fetch("/api/fact-checks", {
            method: "POST",
            headers,
            credentials: "same-origin",
            body: JSON.stringify(payload),
          });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not save Fact-Check.");
        return;
      }

      if (!editingId && evFile && data.id) {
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
          credentials: "same-origin",
          body: fd,
        });
      }

      setFeedback(
        editingId
          ? `Updated Fact-Check: ${slug} (${status})`
          : `Saved Fact-Check: ${data.slug} (${status})`
      );
      resetComposer();
      await loadAllData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save Fact-Check.");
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
        credentials: "same-origin",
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
      await loadAllData();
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
        credentials: "same-origin",
      });
      await loadAllData();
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
        credentials: "same-origin",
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
      await loadAllData();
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
        credentials: "same-origin",
      });
      await loadAllData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete keyword.");
    }
  };

  const handleChangeCredentials = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (newPassword !== confirmNewPassword) {
      setErrorMsg(
        locale === "bn"
          ? "নতুন পাসওয়ার্ড দুটি মিলছে না।"
          : "New passwords do not match."
      );
      return;
    }
    setSavingPassword(true);
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers,
        credentials: "same-origin",
        body: JSON.stringify({
          currentPassword,
          newEmail: newAccountEmail.trim(),
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to update credentials.");
        return;
      }
      setUser(data.user);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setFeedback(
        locale === "bn"
          ? "অ্যাডমিন ইমেইল ও পাসওয়ার্ড সফলভাবে হালনাগাদ হয়েছে।"
          : "Admin email and password updated successfully."
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update credentials.");
    } finally {
      setSavingPassword(false);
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
        <div className="surface-card space-y-5 rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0f4c5c] text-white">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold">
                {locale === "bn" ? "সম্পাদকীয় অ্যাডমিন লগইন" : "Editorial Admin Sign-In"}
              </h2>
              <p className="text-muted text-xs">
                {locale === "bn"
                  ? "ইমেইল-পাসওয়ার্ড অথবা অনুমোদিত Google অ্যাকাউন্ট দিয়ে লগইন করুন"
                  : "Sign in with email & password or your authorized Google account"}
              </p>
            </div>
          </div>

          {loginError && (
            <div role="alert" className="rounded-lg border border-red-700/40 bg-red-500/10 px-3 py-2 text-xs text-red-800 dark:text-red-300">
              {loginError}
            </div>
          )}

          {/* Email + Password Login Form */}
          <form onSubmit={handlePasswordSignIn} className="space-y-3.5">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-bold">
                {locale === "bn" ? "অ্যাডমিন ইমেইল" : "Admin Email"}
              </label>
              <div className="relative mt-1">
                <Mail className="text-muted pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2 pr-3 pl-9 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-bold">
                {locale === "bn" ? "পাসওয়ার্ড" : "Password"}
              </label>
              <div className="relative mt-1">
                <Lock className="text-muted pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2 pr-10 pl-9 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="text-muted absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 hover:text-[var(--ink-primary)]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="brand-bg inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold hover:opacity-90 disabled:opacity-60"
            >
              {loggingIn
                ? locale === "bn"
                  ? "লগইন হচ্ছে..."
                  : "Signing in..."
                : locale === "bn"
                ? "ইমেইল ও পাসওয়ার্ড দিয়ে লগইন"
                : "Sign in with Email & Password"}
            </button>
          </form>

          <div className="flex items-center gap-3 text-xs text-[var(--ink-muted)]">
            <span className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span>{locale === "bn" ? "অথবা" : "OR"}</span>
            <span className="h-px flex-1 bg-[var(--border-subtle)]" />
          </div>

          <button
            type="button"
            disabled={loggingIn}
            onClick={handleGoogleSignIn}
            className="surface-subtle inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold hover:border-[var(--brand-primary)] disabled:opacity-60"
          >
            {locale === "bn" ? "Google দিয়ে সাইন ইন করুন" : "Sign in with Google"}
          </button>

          {fbUser && (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full rounded-xl border border-[var(--border-subtle)] py-2 text-xs font-semibold hover:border-red-600 hover:text-red-700"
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
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5 text-sm">
        <div>
          <span className="font-bold">{user.name}</span>{" "}
          <span className="text-muted font-mono text-xs">
            ({user.email} • {user.authMethod === "password" ? "email/password" : "google"})
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold hover:border-red-600 hover:text-red-700"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />{" "}
          {locale === "bn" ? "লগআউট" : "Sign Out"}
        </button>
      </div>

      {/* Tabs */}
      <div className="scrollbar-none flex overflow-x-auto border-b border-[var(--border-subtle)]">
        {[
          { id: "alerts" as const, icon: BellRing, label: locale === "bn" ? `অটো-অ্যালার্ট (${alerts.length})` : `Auto-Alerts (${alerts.length})`, badge: unreadAlerts },
          { id: "content" as const, icon: FolderKanban, label: locale === "bn" ? `কন্টেন্ট (${factChecks.length + factFiles.length})` : `Content (${factChecks.length + factFiles.length})`, badge: 0 },
          { id: "triage" as const, icon: Inbox, label: locale === "bn" ? `ট্রায়াজ (${triage.length})` : `Triage (${triage.length})`, badge: 0 },
          { id: "composer" as const, icon: FileCheck2, label: editingId ? (locale === "bn" ? "এডিট মোড" : "Edit Check") : (locale === "bn" ? "নতুন ফ্যাক্ট-চেক" : "Composer"), badge: 0 },
          { id: "trash" as const, icon: Archive, label: locale === "bn" ? `ট্র্যাশ (${trashItems.length})` : `Trash (${trashItems.length})`, badge: trashItems.length },
          { id: "sources" as const, icon: Rss, label: locale === "bn" ? `ফিড (${sources.length})` : `Feeds (${sources.length})`, badge: 0 },
          { id: "keywords" as const, icon: ShieldAlert, label: locale === "bn" ? `কিওয়ার্ড (${keywords.length})` : `Keywords (${keywords.length})`, badge: 0 },
          { id: "automation" as const, icon: Radio, label: locale === "bn" ? "অটোমেশন" : "Automation", badge: 0 },
          { id: "account" as const, icon: Lock, label: locale === "bn" ? "পাসওয়ার্ড" : "Account", badge: 0 },
          { id: "audit" as const, icon: ScrollText, label: locale === "bn" ? `অডিট (${audits.length})` : `Audit (${audits.length})`, badge: 0 },
        ].map((tItem) => {
          const Icon = tItem.icon;
          const active = tab === tItem.id;
          return (
            <button
              key={tItem.id}
              type="button"
              onClick={() => setTab(tItem.id)}
              className={`relative inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap px-3.5 py-3 text-xs font-bold sm:px-4 sm:text-sm ${
                active ? "brand-text" : "text-muted hover:text-[var(--ink-primary)]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tItem.label}</span>
              {tItem.badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white ${
                    tItem.id === "trash" ? "bg-amber-700" : "bg-red-700"
                  }`}
                >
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
            void loadAllData();
          }}
          onAction={handleAlertAction}
          onDelete={handleDeleteAlert}
          onOpenInComposer={handleOpenAlertInComposer}
          notificationsEnabled={notificationsEnabled}
          onToggleNotifications={handleToggleNotifications}
        />
      )}

      {/* Real Content Manager */}
      {tab === "content" && (
        <AdminContentPanel
          factChecks={factChecks}
          factFiles={factFiles}
          trashCount={trashItems.length}
          onEditFactCheck={handleEditFactCheck}
          onToggleFactCheckStatus={handleToggleFactCheckStatus}
          onToggleFactFileStatus={handleToggleFactFileStatus}
          onMoveToTrash={(et, id, label) => handleMoveToTrash(et, id, label)}
          onOpenTrash={() => setTab("trash")}
        />
      )}

      {/* Triage Queue */}
      {tab === "triage" && (
        <div className="space-y-3">
          {triage.length === 0 ? (
            <p className="surface-card text-muted rounded-2xl p-8 text-center text-sm">
              {locale === "bn" ? "কোনো টিপ বর্তমানে কিউতে নেই।" : "No submissions in queue."}
            </p>
          ) : (
            triage.map((row) => (
              <div key={row.id} className="surface-card space-y-2 rounded-2xl p-4 text-sm">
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
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status for ${row.trackingCode}`}
                      value={row.status}
                      onChange={(e) => updateTriageStatus(row.id, e.target.value)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 py-1 text-xs font-semibold"
                    >
                      {TRIAGE_STATUSES.map((s) => (
                        <option key={s.key} value={s.key}>
                          {locale === "bn" ? s.labelBn : s.labelEn}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleMoveToTrash("triage_submission", row.id, row.trackingCode)}
                      title={locale === "bn" ? "ট্র্যাশে পাঠান" : "Move to Trash"}
                      aria-label={`Move ${row.trackingCode} to trash`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-700/30 bg-red-500/10 text-red-700 hover:bg-red-500/20 dark:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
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

      {/* Trash & Restore */}
      {tab === "trash" && (
        <AdminTrashPanel
          items={trashItems}
          onRestore={handleRestoreFromTrash}
          onPermanentDelete={handlePermanentDelete}
          onEmptyTrash={handleEmptyTrash}
        />
      )}

      {/* Composer (Create & Edit) */}
      {tab === "composer" && (
        <form onSubmit={handleSaveFactCheck} className="surface-card space-y-4 rounded-2xl p-6 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold">
              {editingId
                ? locale === "bn"
                  ? "ফ্যাক্ট-চেক সম্পাদনা করুন"
                  : "Edit Fact-Check Entry"
                : locale === "bn"
                ? "নতুন ফ্যাক্ট-চেক যুক্ত করুন"
                : "New Fact-Check Entry (Human Review Required)"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetComposer}
                className="surface-subtle rounded-lg px-3 py-1.5 text-xs font-bold"
              >
                {locale === "bn" ? "এডিট বাতিল করে নতুন তৈরি" : "Cancel Edit"}
              </button>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold">Slug (lowercase-hyphens) *</label>
              <input required pattern="[a-z0-9-]+" value={slug} onChange={(e) => setSlug(e.target.value)} disabled={Boolean(editingId)} className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 disabled:opacity-60" placeholder="rangamati-notice-check-2026" />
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
            {!editingId && (
              <label className="surface-subtle inline-flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold">
                <UploadCloud className="h-4 w-4" aria-hidden="true" />
                <span>Attach Evidence Image (auto SHA-256 + dHash)</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setEvFile(e.target.files?.[0] ?? null)} />
              </label>
            )}
            {evFile && <span className="text-muted text-xs font-mono">{evFile.name}</span>}
            <select value={status} onChange={(e) => setStatus(e.target.value as "draft" | "needs_review" | "published")} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs font-bold">
              <option value="draft">Save as Draft</option>
              <option value="needs_review">Needs Second Review</option>
              <option value="published">Publish Immediately</option>
            </select>
            <button type="submit" className="brand-bg inline-flex items-center gap-1.5 rounded-md px-5 py-2 text-sm font-bold">
              {editingId ? <Save className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
              <span>{editingId ? "Update Fact-Check" : "Save Fact-Check"}</span>
            </button>
          </div>
        </form>
      )}

      {/* RSS Watchlist */}
      {tab === "sources" && (
        <div className="space-y-4">
          <form onSubmit={handleAddFeedSource} className="surface-card grid gap-3 rounded-2xl p-5 sm:grid-cols-12">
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
              <div key={s.id} className="surface-card flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 text-xs">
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
          <form onSubmit={handleAddKeyword} className="surface-card grid gap-3 rounded-2xl p-5 sm:grid-cols-12">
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
              <div key={k.id} className="surface-card flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs">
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

      {/* Account & Password Security */}
      {tab === "account" && (
        <form onSubmit={handleChangeCredentials} className="surface-card max-w-xl space-y-4 rounded-2xl p-6 text-sm">
          <div>
            <h2 className="font-display text-xl font-bold">
              {locale === "bn" ? "ইমেইল ও পাসওয়ার্ড পরিবর্তন" : "Admin Email & Password Settings"}
            </h2>
            <p className="text-muted mt-1 text-xs">
              {locale === "bn"
                ? "নতুন পাসওয়ার্ড scrypt দিয়ে নিরাপদে হ্যাশ করে পাবলিক ডিরেক্টরির বাইরে সংরক্ষিত হয়।"
                : "Updated passwords are stored as scrypt hashes strictly outside the public web root."}
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold">
              {locale === "bn" ? "বর্তমান পাসওয়ার্ড" : "Current Password"}
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold">
              {locale === "bn" ? "অ্যাডমিন ইমেইল" : "Admin Email"}
            </label>
            <input
              type="email"
              required
              value={newAccountEmail}
              onChange={(e) => setNewAccountEmail(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold">
                {locale === "bn" ? "নতুন পাসওয়ার্ড (ন্যূনতম ৮ অক্ষর)" : "New Password (min 8 chars)"}
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">
                {locale === "bn" ? "নতুন পাসওয়ার্ড নিশ্চিত করুন" : "Confirm New Password"}
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="brand-bg inline-flex min-h-10 items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>
              {savingPassword
                ? locale === "bn"
                  ? "সংরক্ষণ হচ্ছে..."
                  : "Saving..."
                : locale === "bn"
                ? "নতুন ক্রেডেনশিয়াল সংরক্ষণ করুন"
                : "Update Credentials"}
            </span>
          </button>
        </form>
      )}

      {/* Audit Log */}
      {tab === "audit" && (
        <div className="surface-card table-scroll rounded-2xl p-4" tabIndex={0}>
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
