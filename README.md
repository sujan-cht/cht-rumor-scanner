# CHT Rumor Scanner (সিএইচটি রিউমার স্ক্যানার)

A bilingual (**Bangla primary + English toggle**) fact-checking, live rumor-monitoring, forensic verification, and digital archiving platform focused on the **Chittagong Hill Tracts** (**Rangamati, Khagrachhari, Bandarban**) and indigenous communities of Bangladesh.

Inspired by the editorial discipline and transparent verification workflow of [Rumor Scanner Bangladesh](https://rumorscanner.com/), this application ships with **real, working scanning and forensic tools** powered by standard libraries, Web APIs, live RSS/GDELT feeds, and SSRF-safe server endpoints — zero fake progress bars, zero hardcoded scan outputs, and zero simulated AI detectors.

---

## Core Architecture

- **Framework:** Next.js 16 (App Router, TypeScript), React 19, Tailwind CSS v4.
- **Database:** SQLite (`better-sqlite3` + Drizzle ORM) for zero-config local execution. Schema (`src/db/schema.ts`) uses portable types (`TEXT`, ISO-8601 timestamps, integer booleans) for clean migration to PostgreSQL.
- **Typography & i18n:** `Noto Sans Bengali` & `Hind Siliguri` for Bangla, `Inter` for English; instant `বাংলা / EN` switch synced across cookies and SSR.
- **Security:**
  - Strict Zod v4 request validation & `sanitize-html` metadata stripping.
  - DNS-verified **SSRF protection** (`src/lib/ssrf.ts`) blocking private/loopback/link-local/IPv6/numeric-obfuscated hosts, validating redirects per hop, enforcing timeouts and streaming byte limits.
  - **Opaque session tokens** hashed with SHA-256 in SQLite, `HttpOnly` + `SameSite=Lax` cookies, CSRF header validation, `bcryptjs` password hashing, and in-memory rate limiting.
  - Private tip-line screenshot storage (`data/uploads/`) outside the public webroot — accessible only to authenticated editors.
  - Valid `Schema.org/ClaimReview` JSON-LD embedded on every fact-check entry and downloadable per entry or in archive bundles.
  - Light/dark theme honoring `prefers-color-scheme` and `color-scheme` override with FOUC prevention.

---

## Working Out of the Box (Zero API Keys) vs. Optional API Keys

| Feature | Requires API Key? | Notes |
|---|---|---|
| Editorial Home, Fact-Checks, Living Fact Files (`/fact-files/[slug]`), i-Unit, DIY Guide, Transparency Policies, Archive, Tip-Line (`/submit`) | **No** | Zero-config SQLite + seeded `[DEMO TEMPLATE]` records |
| **Scanner Lab — Tab A:** Live RSS / Atom & GDELT Doc 2.0 Feed Monitor, Unicode BN/EN narrative clustering & spike detection, Risk-Signal Lexicon | **No** | Queries real Google News RSS, Rumor Scanner, Fact-Watch, Dismislab, GDELT Doc 2.0, and custom URLs |
| **Scanner Lab — Tab B:** EXIF/XMP/IPTC/C2PA Inspector (`exifr`), Error Level Analysis (ELA), Photocard Wipe Slider, `SHA-256` + `dHash` Archive Hash Matcher, Victim-Safety Blur & Redaction Studio | **No** | 100% client-side in browser — sensitive images are **never** uploaded |
| **Scanner Lab — Tab C:** Video Keyframe Extractor (`<video>` + `<canvas>`), ZIP export (`jszip`), YouTube thumbnail inspector, `dHash` check, Reverse Search Hub | **No** | 100% client-side |
| **Scanner Lab — Tab D:** SSRF-safe URL metadata snapshotter, HTML SHA-256, public **RDAP** domain age lookup, Wayback Machine / `archive.today` launchers, official cross-search panel | **No** | Live server-side inspection + public RDAP |
| **Scanner Lab — Tab E:** Google Fact Check Tools API | Optional (`GOOGLE_FACTCHECK_API_KEY`) | Gracefully shows `.env.local` instructions if absent |
| **Scanner Lab — Tab E:** Gemini Verification Assistant (`@google/genai` + `gemini-helium` + Google Search grounding) | Optional (`GEMINI_API_KEY`) | Drafts `[Needs Verification]` scaffolds & multilingual queries (BN/EN/Burmese/Thai/Hindi/Assamese). Disables only the draft button if absent. |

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
All core features and Scanner Lab Tabs A–D work without filling in any API keys.

### 3. Initialize & seed database
```bash
npm run db:seed
```
- Creates SQLite tables automatically (`data/cht-rumor-scanner.db`).
- Seeds **clearly labeled `[DEMO TEMPLATE]`** records (zero defamatory claims or fabricated quotes attributed to real people).
- Computes **real `SHA-256` and 64-bit perceptual `dHash`** digests for the editorial images in `public/images/` — try uploading `public/images/cht-hills-editorial.jpg` in **Scanner Lab → Tab B** to see an exact archive hash match.
- Creates a bootstrap admin user (reads `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` from env, or prints a random one-time password once to stdout).

### 4. Create / reset an admin account anytime
```bash
npm run db:create-admin
```
Or non-interactively:
```bash
ADMIN_EMAIL=editor@example.org ADMIN_PASSWORD='use-a-strong-passphrase' npm run db:create-admin
```

### 5. Run the development server
```bash
npm run dev
```
Open `http://localhost:3000`.

---

## Scheduled RSS & GDELT Scanning

Run a manual CLI scan anytime:
```bash
# Dry run (prints live source status, clusters, and flagged items)
npm run scan:feeds -- --dry-run

# Persist new hits to SQLite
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
```

---

## Deployment Options

- **Node.js / VPS (Recommended for SQLite):** Build with `npm run build` and run `npm start` behind HTTPS (Caddy/Nginx), mounting persistent storage for `data/`.
- **Docker:** Use a multi-stage Node 22 Alpine/Bookworm image mounting `/app/data` as a volume for SQLite + `UPLOAD_DIR`.
- **PostgreSQL / Serverless (Vercel):** Swap `drizzle-orm/sqlite-core` column definitions in `src/db/schema.ts` for `drizzle-orm/pg-core`, point `DATABASE_URL` to Neon/Supabase/Postgres, and move `UPLOAD_DIR` to S3/R2 object storage.

---

## Responsible Reporting & Victim-Safety Guidelines

1. **Human Review Mandate:** AI drafts, keyword risk scores, and automated feed flags are **never** published automatically. Only human editors may assign verdicts.
2. **Competing Perspectives & Neutrality:** Whenever official statements, local councils, and regional portals conflict without independent documentary proof, document every viewpoint inside the **Competing Perspectives / Right of Reply** section and use `DISPUTED_UNVERIFIED`.
3. **Victim & Minor Anonymization:** Before archiving or sharing screenshots, always use **Scanner Lab → Tab B → Victim-Safety Blur & Redaction Studio** to redact victims' faces, personal handles, phone numbers, and gratuitous hate speech.
4. **Transparent Corrections:** Never silently overwrite published verdicts. Record timestamped clarifications or verdict changes in the article's **Correction Log** and public `/transparency/corrections` page.
5. **Template Disclaimer:** Seed records in this repository are strictly `[DEMO TEMPLATE]` entries illustrating editorial workflows and data formats.
