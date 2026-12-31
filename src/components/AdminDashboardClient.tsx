"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  FileCheck2,
  Inbox,
  KeyRound,
  LogOut,
  Plus,
  Rss,
  ScrollText,
  ShieldAlert,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import {
  DISTRICTS,
  MEDIA_TYPES,
  RISK_CATEGORIES,
  TRIAGE_STATUSES,
  VERDICTS,
  VERDICT_KEYS,
  getDistrictLabel,
} from "@/lib/constants";
import { formatBilingualDateTime } from "@/lib/i18n";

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

type AdminTab = "triage" | "composer" | "sources" | "keywords" | "audit";

export function AdminDashboardClient() {
  const { locale } = useLanguage();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [csrfToken, setCsrfToken] = useState<string>("");

  // Login form
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard state
  const [tab, setTab] = useState<AdminTab>("triage");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
  const [newKwCategory, setNewKwCategory] = useState("casualty_claim");
  const [newKwSeverity, setNewKwSeverity] = useState("medium");

  const loadAllData = useCallback(async () => {
    const [tr, sr, kw, au] = await Promise.all([
      fetch("/api/triage").then((r) => (r.ok ? r.json() : { items: [] })),
      fetch("/api/admin/sources").then((r) => (r.ok ? r.json() : { items: [] })),
      fetch("/api/admin/keywords").then((r) => (r.ok ? r.json() : { items: [] })),
      fetch("/api/admin/audit").then((r) => (r.ok ? r.json() : { items: [] })),
    ]);
    setTriage(tr.items || []);
    setSources(sr.items || []);
    setKeywords(kw.items || []);
    setAudits(au.items || []);
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated && d.user) {
          setUser(d.user);
          setCsrfToken(d.csrfToken || "");
          loadAllData();
        }
      })
      .finally(() => setCheckingAuth(false));
  }, [loadAllData]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed.");
      setUser(data.user);
      setCsrfToken(data.csrfToken || "");
      setPassword("");
      await loadAllData();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setCsrfToken("");
  };

  const updateTriageStatus = async (id: string, nextStatus: string) => {
    setErrorMsg(null);
    setFeedback(null);
    const res = await fetch(`/api/triage/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": csrfToken,
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      setErrorMsg("Failed to update triage status.");
      return;
    }
    setFeedback(`Updated status → ${nextStatus}`);
    await loadAllData();
  };

  const handleCreateFactCheck = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    const res = await fetch("/api/fact-checks", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": csrfToken,
      },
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
      await fetch("/api/evidence/upload", {
        method: "POST",
        headers: { "x-csrf-token": csrfToken },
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
    setEvFile(null);
    await loadAllData();
  };

  const handleAddFeedSource = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    const res = await fetch("/api/admin/sources", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": csrfToken,
      },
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
  };

  const handleDeleteSource = async (id: string) => {
    await fetch(`/api/admin/sources?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "x-csrf-token": csrfToken },
    });
    await loadAllData();
  };

  const handleAddKeyword = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    const res = await fetch("/api/admin/keywords", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": csrfToken,
      },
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
  };

  const handleDeleteKeyword = async (id: string) => {
    await fetch(`/api/admin/keywords?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "x-csrf-token": csrfToken },
    });
    await loadAllData();
  };

  if (checkingAuth) {
    return <div className="surface-card rounded-xl p-8 text-sm">Checking editorial session...</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md">
        <form onSubmit={handleLogin} className="surface-card space-y-4 rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0f4c5c] text-white">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold">
                {locale === "bn" ? "সম্পাদকীয় লগইন" : "Editorial Desk Sign-In"}
              </h2>
              <p className="text-muted text-xs">Role-based access • bcrypt + CSRF protected</p>
            </div>
          </div>

          {loginError && (
            <div role="alert" className="rounded border border-red-700/40 bg-red-500/10 px-3 py-2 text-xs text-red-800 dark:text-red-300">
              {loginError}
            </div>
          )}

          <div>
            <label htmlFor="admin-email" className="block text-xs font-bold">Email</label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="admin-pass" className="block text-xs font-bold">Password</label>
            <input
              id="admin-pass"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loggingIn}
            className="brand-bg w-full rounded-md py-2.5 text-sm font-bold hover:opacity-90 disabled:opacity-60"
          >
            {loggingIn ? "Signing in..." : "Sign In"}
          </button>
          <p className="text-muted text-xs">
            Create or reset an admin account locally with{" "}
            <code className="font-mono">npm run db:create-admin</code>.
          </p>
        </form>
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
      <div className="flex overflow-x-auto border-b border-[var(--border-subtle)]">
        {[
          { id: "triage" as const, icon: Inbox, label: `Triage Queue (${triage.length})` },
          { id: "composer" as const, icon: FileCheck2, label: "Fact-Check Composer" },
          { id: "sources" as const, icon: Rss, label: `RSS Watchlist (${sources.length})` },
          { id: "keywords" as const, icon: ShieldAlert, label: `Risk Lexicon (${keywords.length})` },
          { id: "audit" as const, icon: ScrollText, label: `Audit Log (${audits.length})` },
        ].map((tItem) => {
          const Icon = tItem.icon;
          const active = tab === tItem.id;
          return (
            <button
              key={tItem.id}
              type="button"
              onClick={() => setTab(tItem.id)}
              className={`relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-3 text-xs font-bold sm:text-sm ${
                active ? "brand-text" : "text-muted hover:text-[var(--ink-primary)]"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tItem.label}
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
                <div className="text-muted flex flex-wrap gap-4 text-xs">
                  {row.suspectUrl && <span className="break-all">URL: {row.suspectUrl}</span>}
                  {row.attachmentPath && (
                    <a href={row.attachmentPath} target="_blank" rel="noopener noreferrer" className="brand-text font-bold hover:underline">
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
