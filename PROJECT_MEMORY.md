# Maritime Treaties Atlas — Project Memory & Context

> Use this document at the start of any new session to pick up immediately with full context.

## 1. Project Mission & Audience
- **Goal:** Replace IMO's static downloadable Excel spreadsheet with a visually distinctive, fast, interactive public web platform where anyone can explore, compare, query, and export ratification and denunciation status of international maritime treaties by state.
- **Audience:** Mixed — maritime lawyers & compliance officers, shipping companies, flag & port state authorities, students/researchers, and the general public. Design follows **progressive disclosure** (calm, scannable first glance; deep analytical tools one click away).
- **Founder workflow:** The owner has no coding experience and relies on the AI assistant to write, verify, and push code via the GitHub connector. Keep updates zero-code wherever possible.

---

## 2. Live Infrastructure & Repositories
- **GitHub Repository:** `https://github.com/shaltootm-hue/maritime-treaties-atlas` (branch `main` is protected — pull request required; never push directly to `main`)
- **Production Domain:** `https://maritimetreaties.org` (`http:` and `www.maritimetreaties.org` permanently 301-redirect to `https://maritimetreaties.org`)
- **Hosting / Deployment:** **Cloudflare Workers (Static Assets + Worker entrypoint)** via Workers Builds from GitHub
  - Config file: [`wrangler.jsonc`](./wrangler.jsonc) (`main = "./worker/index.js"`, `assets.directory = "./dist"`, `not_found_handling = "single-page-application"`, `run_worker_first = true`, custom domain routes for `maritimetreaties.org` and `www.maritimetreaties.org`)
  - Worker entrypoint: [`worker/index.js`](./worker/index.js) — apex/HTTPS redirect, 301 legacy treaty slug & `t-rkiye` redirects, 301 trailing-slash normalization for `/state/…`, `/treaty/…`, `/states`, `/treaties`, `/about`, `/methodology`, `/legal`, real 404 HTML page for unknown `/state/*` or `/treaty/*` paths, HSTS (apex only), strict CSP, security headers, `X-Robots-Tag: noindex, nofollow` on non-apex preview hosts, and cache headers (`must-revalidate` HTML, immutable `/assets/`).
  - Build command: `npm run build` (`vite build && node scripts/prerender.mjs`) — builds the React SPA and pre-renders 271 crawlable static HTML pages plus `dist/sitemap.xml`.
  - Workflow: every change goes on a feature branch → pull request → Cloudflare preview at `https://<branch>-maritime-treaties-atlas.shaltootm.workers.dev` → owner reviews preview and merges to `main`, which auto-deploys to `https://maritimetreaties.org`.
- **Google Drive Source Folder:** `IMO Conventions Ratification status/` (Folder ID: `1Ig1sskZi3X22zvw7_TWM5HyH068eQQBR`, file `x-Status (1).xlsx` ID: `1hHtb7eXpLxs2VqREHo7q794IvKXLvqlC`)

---

## 3. Agreed Visual Identity & UX Decisions
- **Brand Direction:** **Pelagic Folio** — Tactile Folio hydrographic aesthetic with layered sea-mist surfaces, deep Pelagic Emerald authority, and warm Signal-Buoy Terracotta accents. Generous `16px` (`rounded-2xl`) card corners, `8px` (`rounded-lg`) controls, `9999px` pill badges, crisp `1px` tonal borders, and soft diffused ambient shadows (`0 8px 24px -6px rgba(0, 32, 24, 0.08)`).
- **Color Tokens (`src/index.css`):**
  - Light (Sea-Mist — Default): Surface `#F7FAF8`, Paper Card `#FFFFFF`, Container Low `#F1F4F2`, Primary Pelagic Emerald `#004435` / `#135D4B`, Secondary/Accent Signal-Buoy Terracotta `#A23E18` / `#C85A32` (soft tint `#FFEDE8`), Ink `#181C1C`, Muted `#3F4945`, Outline Variant `#BFC9C3`.
  - Dark: Surface `#101413`, Card `#181C1C`, Primary `#90D4BD`, Secondary `#FFB59C`, Accent Soft `#852A03`, Text `#E0E3E1`, Muted `#BFC9C3`, Outline Variant `#3F4945`.
- **Typography:** `Space Grotesk` (display & headlines), `PT Sans` (body & UI labels), `Space Mono` (coordinates, treaty codes, tabular numbers).
- **First-Screen Layout:** **Split-Screen Living Archive Hero + Core Instruments + Research Workflows**
  - Top Archive Metadata Strip (`#004435` light / `#0B0F0E` dark with terracotta dot + London/New York coordinates) showing live data dates (`DATA: IMO AS AT <date> · UN AS AT <date>` derived from `asOfIMO`/`asOfUN`) + sticky paper header (`h-16` desktop / `h-14` mobile with `[MT]` badge, 6 nav links, `Share`, `CSV`, Theme toggle, and mobile drawer).
  - Hero with **Universal Lookup** (searches all 201 states & 64 treaties + quick-jump pills) paired with a live UNCLOS 1982 SVG chart preview and 4-metric corpus snapshot.
  - **Core Legal Instruments** (3 cards: UNCLOS 1982, BBNJ Agreement 2023, 60 IMO Conventions) and **Research Workflows** (4 interactive cards).
- **Interactive Atlas UX (`?view=map`):**
  - Launches with **no state pre-selected** (`mapEntityIdx = null`) so the world map opens cleanly at **100% full width** (`lg:col-span-12`) with no highlighted country and the `Inspect a state...` toolbar selector showing its placeholder.
  - The right-hand **State Inspector** (`lg:col-span-4`, `folio-card`) opens **on demand** when clicking a country/pin, picking a state in `Inspect a state...`, or opening an explicit deep link (`&state=<slug>`).
  - Dismissing the inspector via its top-right `×` button (`aria-label="Close state inspector"`), pressing `Escape`, or clicking empty ocean background resets selection to `null`, removes `&state=` from the URL, and restores the full-width map.
  - **Real hub views (`/states/` and `/treaties/`):** Opening `/states/` or `/treaties/` (or clicking the **States** or **Conventions** nav tabs) keeps the hub URL, uses `HUB_TITLES` from `src/utils/seoMeta.js`, and renders a searchable hub directory — all 201 States & entities A–Z on `/states/` and all 64 treaties grouped by category on `/treaties/` — where every entry is a real `<a href>` link to its detail page. Browser back/forward navigates cleanly between hub and detail views.
- **URL Structure & Deep Links:**
  - Clean canonical paths with trailing slashes: `/state/<slug>/` (201 pages, NFD accent-folded e.g. `turkiye`), `/treaty/<slug>/` (64 pages), `/states/`, `/treaties/`, `/about/`, `/methodology/`, `/legal/`.
  - Analytical views keep query-string URLs (`/?view=map|compare|matrix|analytics`, `&mode=convention|heatmap`, `&treaty=<slug>`, `&state=<slug>`, `&compare=...`), and legacy query slugs (`?view=conventions&treaty=ballastwater-2004`, `?state=t-rkiye`) remain supported.

---

## 4. Tech Stack & Architecture
- **Frontend:** Vite 6 + React 19 + Tailwind CSS v4 (`@tailwindcss/vite`) + `lucide-react`
- **Data Files:**
  - `src/data/maritimeData.json` — Combined dataset: **201 entities** (197 States incl. State of Palestine, 3 Associate Members, EU) × **64 instruments** (4 UN Law of the Sea + 60 IMO). All displayed data dates across the top strip, footer, citations, and static pages are derived directly from `asOfIMO` and `asOfUN`.
  - `src/data/treatyNames.json` — Owner-approved treaty short display names, official titles, public slugs, and legacy slugs; joined by index `i` (0–63) with `maritimeData.json` in `src/utils/maritimeStore.js` (validated 64 ↔ 64 and 201 unique state slugs on every build).
  - `src/data/worldMap.json` — Pre-projected Natural Earth 1 SVG geometry (176 country polygons + 34 small flag-state/island pin markers + ocean sphere + 30° graticule)
  - Official IMO workbook (`x-Status.xlsx`) is **never committed** (`*.xlsx` and `data/*.xlsx` are gitignored).
- **Pre-rendering & SEO (`scripts/prerender.mjs` + `src/utils/seoMeta.js`):**
  - Runs automatically after `vite build` to generate 271 static HTML pages (`dist/state/<slug>/index.html`, `dist/treaty/<slug>/index.html`, `dist/states/index.html`, `dist/treaties/index.html`, `dist/about/index.html`, `dist/methodology/index.html`, `dist/legal/index.html`, and prerendered `dist/index.html`) with page-specific `<title>`, `<meta name="description">`, `<link rel="canonical">`, Open Graph/Twitter tags, and JSON-LD (`Dataset` on home, `BreadcrumbList` on state and treaty pages).
  - Generates `dist/sitemap.xml` (271 canonical URLs, no `?view=` URLs) using the later of `asOfIMO`/`asOfUN` for data pages and build date for institutional pages.
- **Manual Data Pipeline (no automatic IMO downloads):**
  - Each month, the owner downloads IMO's `x-Status.xlsx` workbook by hand and gives its local path to the coding agent. The agent runs `scripts/update_data.py --xlsx <path>` and `scripts/diff_data.py` on a branch and opens a PR with the changes report; Claude reviews; the owner approves.
  - `scripts/update_data.py` — Zero-dependency Python 3 script that requires `--xlsx <local path>`, validates ZIP + worksheet structure, parses the local workbook, and scrapes live UN Treaty Collection Chapter XXI tables (`XXI-6` UNCLOS, `XXI-6-a` Part XI, `XXI-7` Fish Stocks, `XXI-10` BBNJ).
  - `scripts/diff_data.py` — Compares old vs. new `maritimeData.json` and emits a Markdown changes report (as-of dates, totals before/after, per-treaty new parties/denunciations/removals, unmatched UN state names).

---

## 5. Decisions (15 Dec 2026)
- **PR-only workflow:** `main` is protected; all code and data changes arrive via branches and pull requests with Cloudflare Workers preview deployments (`<branch>-maritime-treaties-atlas.shaltootm.workers.dev`), reviewed and merged by the owner.
- **IMO workbook downloaded manually, never committed:** `data/x-Status.xlsx` is removed from git and gitignored; no code or GitHub workflow downloads from IMO. The owner downloads it by hand each month and passes the local path via `--xlsx`.
- **MIT licence for code:** Added `LICENSE` (MIT, source code only; official IMO/UN depositary records remain authoritative) and linked "open-source" mentions to the GitHub repo.
- **Owner named on About:** Added "Who runs this site" (Mohamed Shaltoot, personal project, unfunded/unaffiliated) and "How this site was built" (developed with AI tools: Claude (by Anthropic), and Gemini and Antigravity (by Google); owner makes decisions/corrections; data from official IMO/UN depositaries) to the About page, plus a footer link to sister site SAR Globe (`sarglobe.org`).
- **Static pages & SEO:** Pre-rendered all 201 state pages, 64 treaty pages, 2 hub pages, 3 institutional pages, and home with owner-approved display names (`src/data/treatyNames.json`), clean trailing-slash URLs, Worker 301 legacy redirects and 404 handling, generated `dist/sitemap.xml`, dynamic `asOfIMO`/`asOfUN` dates, and `corrections@maritimetreaties.org` on Methodology and Legal Notice.

## 5b. Decisions & Fixes (26 Dec 2026)
- **Root cause of the `/treaties/` and `/states/` URL-rewrite bug (seen live 25 Dec 2026):** In `src/App.jsx`, `readInitialURLState()` mapped `/treaties/` and `/states/` to the `'conventions'` and `'states'` tabs with no selected treaty or State. React state defaults (`UNCLOS 1982` index `0` and `Norway`) then filled the empty selection, and the URL-sync effect rewrote `/treaties/` → `/treaty/unclos-1982/` and `/states/` → `/state/norway/` (URL, title, and content). As a result, Google treated `/treaties/` and `/treaty/unclos-1982/` as the same page and dropped the UNCLOS page from its index.
- **Real hub views & canonical sync:** `selectedConvIdx` and `selectedEntityIdx` now initialize to `null` when no treaty or State is in the URL; `ConventionsView` and `StatesView` render real hub directory views when nothing is selected; `handlePopState` clears selection when returning to a hub URL; and the URL-sync effect updates `<link rel="canonical">` to `https://maritimetreaties.org` + the canonical path (including on preview hosts).
- **Home quick jumps & static summaries:** Home quick-jump chips are now real `<a href>` links opening treaty/State detail pages. The 11 existing hand-written summaries from `TREATY_METADATA_OVERRIDES` (extracted to `src/utils/treatyMetadataOverrides.js` with owner-approved edits for CLC 1969 and MARPOL Annexes I and II) are now printed in static HTML and listed in `docs/summaries-review.md`. Every treaty page also states clearly that signatories who are not parties are not counted.
- **About page contact & manual IMO downloads:** Added `contact@maritimetreaties.org` and `corrections@maritimetreaties.org` (`mailto:`) under "Who runs this site" on `/about/` (app and static HTML) plus the LinkedIn link in static HTML. Removed `.github/workflows/update-data.yml` and all automatic IMO download code from `scripts/update_data.py` so `--xlsx <local path>` is required.

---

## 6. Planned Next Enhancements (Backlog)
- Add non-IMO maritime treaties such as **ILO MLC 2006** (Maritime Labour Convention) and UNCTAD/CMI instruments.
- Plain-English treaty summaries, adoption/entry-into-force years, and direct links to official IMO/UN texts.
- Additional maritime statistics: world merchant fleet tonnage % per convention, entry-into-force thresholds, regional blocs (EU, ASEAN, Paris MoU, Tokyo MoU), and monthly ratification changelog diffs.
- Methodology & "Cite this data" modal/page for academic & legal trust.
