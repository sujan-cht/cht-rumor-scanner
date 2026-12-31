# CHT Rumor Scanner (সিএইচটি রিউমার স্ক্যানার)

A bilingual (**Bangla primary + English toggle**) fact-checking, live rumor-monitoring, forensic verification, and digital archiving platform focused on the **Chittagong Hill Tracts** (**Rangamati, Khagrachhari, Bandarban**) and indigenous communities of Bangladesh.

Inspired by the editorial discipline and transparent verification workflow of [Rumor Scanner Bangladesh](https://rumorscanner.com/), this application ships with **real, working scanning and forensic tools** powered by standard libraries, Web APIs, live RSS/GDELT feeds, and SSRF-safe server endpoints — zero fake progress bars, zero hardcoded scan outputs, and zero simulated AI detectors.

---

## Core Architecture

- **Framework:** Next.js 16 (App Router, TypeScript), React 19, Tailwind CSS v4, custom production server (`server.js`).
- **Database:** **Cloud Firestore (Enterprise Edition)** accessed strictly server-side via `firebase-admin` (`src/lib/firestore-data.ts`). Client-side Firestore writes are disabled across all collections (`firestore.rules`).
- **Authentication:** **Firebase Auth (Google Sign-In)** with server-side ID token verification (`firebase-admin/auth` `verifyIdToken()`), requiring a verified email matching the bootstrapped editorial administrator (`src/lib/auth.ts`).
- **Typography & i18n:** `Noto Sans Bengali` & `Hind Siliguri` for Bangla, `Inter` for English; instant `বাংলা / EN` switch synced across cookies and SSR.
- **Security:**
  - Strict Zod v4 request validation & `sanitize-html` metadata stripping (double-entity decode safe).
  - DNS-verified **SSRF protection** (`src/lib/ssrf.ts`) blocking private/loopback/link-local/IPv6/numeric-obfuscated hosts, validating redirects per hop, enforcing timeouts and streaming byte limits.
  - Strict **Firestore Security Rules** (`firestore.rules`): all writes disabled from client SDKs; operational, child, and private tip-line/audit collections restricted to verified admin reads; published fact-checks/fact-files readable only when `status == 'published'`.
  - Valid `Schema.org/ClaimReview` JSON-LD embedded on every published fact-check entry and downloadable per entry or in archive bundles.
  - Unpublished drafts hidden from public SSR pages and GET API endpoints.
  - Light/dark theme honoring `prefers-color-scheme` and `color-scheme` override with FOUC prevention.

---

## Working Out of the Box (Zero Extra API Keys) vs. Optional API Keys

| Feature | Requires Extra API Key? | Notes |
|---|---|---|
| **Editorial Home, Fact-Checks (Truth Sandwich & Trust Label), Living Fact Files, i-Unit, Archive, Tip-Line (`/submit`)** | **No** | Powered by Cloud Firestore + seeded `[DEMO TEMPLATE]` records |
| **Interactive Handbook (`/diy`)** | **No** | SIFT + 4-Pillar persistent checklist, First Draft 7-Types & Mis/Dis/Mal matrix, Truth Sandwich builder, Prebunking cards, MRDI/Verification Handbook/Factcheck.bg/IberCHECK/Debunking Handbook library |
| **PWA App Shell & Share Target** | **No** | Installable app (`manifest.ts`, `public/sw.js`, `/offline`), mobile bottom tab bar, Android/mobile Share → `CHT Scanner` directly into `/submit` |
| **Scanner Lab — Tab A:** Quick Claim & Hate-Speech Analyzer | **No** | 100% client-side/offline Bangla/English/Banglish analyzer flagging CHT anti-Indigenous hate speech, propaganda, mis-/dis-/malinformation, manipulation tactics, URL lookalikes, and 1-tap Admin Alerts |
| **Scanner Lab — Tab B:** Live RSS / Atom & GDELT Doc 2.0 Feed Monitor | **No** | Queries real Google News RSS (incl. CHT hate/rumor queries), Rumor Scanner, Fact-Watch, Dismislab, GDELT Doc 2.0; auto-alerts Admin on high/critical hits |
| **Scanner Lab — Tab C:** EXIF/XMP/IPTC/C2PA Inspector (`exifr`), ELA, Wipe Slider, `SHA-256` + `dHash`, Redaction Studio | **No** | 100% client-side in browser — sensitive images are **never** uploaded |
| **Scanner Lab — Tab D:** Video Keyframe Extractor, ZIP export, YouTube thumbnails, Reverse Search Hub | **No** | 100% client-side |
| **Scanner Lab — Tab E:** SSRF-safe URL metadata snapshotter, Lookalike/Impersonation Detector, Content Risk Analyzer, RDAP age, Wayback/`archive.today` | **No** | Live server-side inspection + public RDAP + 1-click Admin Alert |
| **Scanner Lab — Tab F:** Google Fact Check Tools API & Optional Gemini Assistant | Optional (`GOOGLE_FACTCHECK_API_KEY`, `GEMINI_API_KEY`) | Gracefully degrades if absent |
| **Automated Admin Alert Inbox (`/admin`) & Inbound Watcher API (`POST /api/alerts/ingest`)** | **No** (Inbox built-in); Optional Telegram / Webhook / Email | Always persists to Firestore `admin_alerts`; optionally pushes instantly via `TELEGRAM_BOT_TOKEN`, `ADMIN_ALERT_WEBHOOK_URL` (Discord/Slack/Generic), or `RESEND_API_KEY` |

---

## Local Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment (optional)
```bash
cp .env.example .env.local
```
Core features and Scanner Lab Tabs A–D run without extra API keys. Local SSR reads require Google Application Default Credentials (`gcloud auth application-default login` or `GOOGLE_APPLICATION_CREDENTIALS`) with access to the configured Firestore database (`firebase-applet-config.json`).

### 3. Seed default RSS watchlist & risk lexicon
```bash
npm run db:seed
```
Seeds default CHT/Bangladesh RSS & GDELT feeds and risk-signal keywords using `merge: true` (preserving existing editorial records).

### 4. Run the development server
```bash
npm run dev
```
Open `http://localhost:3000`. Sign in to `/admin` using the authorized Google account.

---

## Scheduled RSS & GDELT Scanning

Run a manual CLI scan anytime:
```bash
# Dry run (prints live source status, clusters, and flagged items)
npm run scan:feeds -- --dry-run

# Persist new hits to Firestore
npm run scan:feeds
```
A scheduled GitHub Actions workflow is included at `.github/workflows/feed-scan.yml` (runs every 6 hours). Set repository secrets `SCAN_ENDPOINT_URL` (e.g., `https://your-domain/api/scan/feeds`) and `SCAN_CRON_SECRET` to persist hits automatically into your live deployment.

---

## Scripts & Verification

```bash
npm run typecheck   # TypeScript strict check (tsc --noEmit)
npm run lint        # ESLint
npm test            # Vitest unit tests (BN/EN clustering, dHash, SSRF, ClaimReview, sanitization)
npm run build       # Production Next.js build
npm start           # Production custom server (server.js, respects $PORT)
```

---

## Deployment

Deployed on **Google Cloud Run** (`nodejs24`, `asia-southeast1`) backed by **Cloud Firestore Enterprise** and **Firebase Authentication (Google Sign-In)**. Deploy Firestore security rules via `gcloud alpha firebase security-rules release` and deploy source via `gcloud alpha run deploy` (`--no-build --base-image=nodejs24 --run-upload`).

---

## Responsible Reporting & Victim-Safety Guidelines

1. **Human Review Mandate:** AI drafts, keyword risk scores, and automated feed flags are **never** published automatically. Only human editors may assign verdicts.
2. **Competing Perspectives & Neutrality:** Whenever official statements, local councils, and regional portals conflict without independent documentary proof, document every viewpoint inside the **Competing Perspectives / Right of Reply** section and use `DISPUTED_UNVERIFIED`.
3. **Victim & Minor Anonymization:** Before archiving or sharing screenshots, always use **Scanner Lab → Tab B → Victim-Safety Blur & Redaction Studio** to redact victims' faces, personal handles, phone numbers, and gratuitous hate speech.
4. **Transparent Corrections:** Never silently overwrite published verdicts. Record timestamped clarifications or verdict changes in the article's **Correction Log** and public `/transparency/corrections` page.
5. **Template Disclaimer:** Seed records in this repository are strictly `[DEMO TEMPLATE]` entries illustrating editorial workflows and data formats.
