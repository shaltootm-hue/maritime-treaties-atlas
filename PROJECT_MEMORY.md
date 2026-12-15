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
  - Config file: [`wrangler.jsonc`](./wrangler.jsonc) (`main = "./worker/index.js"`, `assets.directory = "./dist"`, `not_found_handling = "single-page-application"`, `run_worker_first = true`, custom domain routes for `maritimetreaties.org` and `www.maritimetreaties.org`, plus `"workers_dev": false`, `"preview_urls": true`, and `"previews": {}` so `npx wrangler preview` works for branch previews and production deploys keep preview URLs enabled)
  - Worker entrypoint: [`worker/index.js`](./worker/index.js) — apex/HTTPS redirect, HSTS (apex only), strict CSP (`script-src` has zero `'unsafe-inline'`; theme init externalized to `public/theme-init.js`), security headers, `X-Robots-Tag: noindex, nofollow` on non-apex preview hosts, and cache headers (`must-revalidate` HTML, immutable 1-year `/assets/`).
  - Build command: `npm run build`
  - Workflow: every change goes on a feature branch → pull request → Cloudflare preview (`https://<deployment-id>-maritime-treaties-atlas.shaltootm.workers.dev`, posted in the Cloudflare PR comment) → owner reviews preview → merge **only** after the owner explicitly says `yes` in chat for that specific PR (`CLAUDE.md`) → `main` auto-deploys to `https://maritimetreaties.org`.
- **Google Drive Source Folder:** `IMO Conventions Ratification status/` (Folder ID: `1Ig1sskZi3X22zvw7_TWM5HyH068eQQBR`, file `x-Status (1).xlsx` ID: `1hHtb7eXpLxs2VqREHo7q794IvKXLvqlC`)

---

## 3. Agreed Visual Identity & UX Decisions
- **Brand Direction:** **Pelagic Folio** — Tactile Folio hydrographic aesthetic with layered sea-mist surfaces, deep Pelagic Emerald authority, and warm Signal-Buoy Terracotta accents. Generous `16px` (`rounded-2xl`) card corners, `8px` (`rounded-lg`) controls, `9999px` pill badges, crisp `1px` tonal borders, and soft diffused ambient shadows (`0 8px 24px -6px rgba(0, 32, 24, 0.08)`).
- **Color Tokens (`src/index.css`):**
  - Light (Sea-Mist — Default): Surface `#F7FAF8`, Paper Card `#FFFFFF`, Container Low `#F1F4F2`, Primary Pelagic Emerald `#004435` / `#135D4B`, Secondary/Accent Signal-Buoy Terracotta `#A23E18` / `#C85A32` (soft tint `#FFEDE8`), Ink `#181C1C`, Muted `#3F4945`, Outline Variant `#BFC9C3`.
  - Dark: Surface `#101413`, Card `#181C1C`, Primary `#90D4BD`, Secondary `#FFB59C`, Accent Soft `#852A03`, Text `#E0E3E1`, Muted `#BFC9C3`, Outline Variant `#3F4945`.
- **Typography:** `Space Grotesk` (display & headlines), `PT Sans` (body & UI labels), `Space Mono` (coordinates, treaty codes, tabular numbers).
- **First-Screen Layout:** **Split-Screen Living Archive Hero + Core Instruments + Research Workflows**
  - Top Archive Metadata Strip (`#004435` light / `#0B0F0E` dark with terracotta dot + London/New York coordinates) + sticky paper header (`h-16` desktop / `h-14` mobile with `[MT]` badge, 6 nav tabs, `Share`, `CSV`, Theme toggle, and mobile drawer).
  - Hero with **Universal Lookup** (searches all 201 states & 64 treaties + quick-jump pills) paired with a live UNCLOS 1982 SVG chart preview and 4-metric corpus snapshot.
  - **Core Legal Instruments** (3 cards: UNCLOS 1982, BBNJ High Seas Treaty, 60 IMO Conventions) and **Research Workflows** (4 interactive cards).
- **Interactive Atlas UX (`?view=map`):**
  - Launches with **no state pre-selected** (`mapEntityIdx = null`) so the world map opens cleanly at **100% full width** (`lg:col-span-12`) with no highlighted country and the `Inspect a state...` toolbar selector showing its placeholder.
  - The right-hand **State Inspector** (`lg:col-span-4`, `folio-card`) opens **on demand** when clicking a country/pin, picking a state in `Inspect a state...`, or opening an explicit deep link (`&state=<slug>`).
  - Dismissing the inspector via its top-right `×` button (`aria-label="Close state inspector"`), pressing `Escape`, or clicking empty ocean background resets selection to `null`, removes `&state=` from the URL, and restores the full-width map.
  - **Safeguard for `STATES` tab (`?view=states`):** Retains a valid fallback state (Norway) when opened without `&state=` so the dossier view never renders empty.
- **Shareable Deep-Link URLs:** Synced via `URLSearchParams` (`?view=map|states|conventions|compare|matrix|analytics`, `&mode=convention|heatmap`, `&treaty=<slug>`, `&state=<slug>` omitted on `?view=map` when no state is selected, `&compare=...`).

---

## 4. Tech Stack & Architecture
- **Frontend:** Vite 6 + React 19 + Tailwind CSS v4 (`@tailwindcss/vite`) + `lucide-react` (theme initialization in `public/theme-init.js` for strict CSP without inline scripts)
- **Data Files:**
  - `src/data/maritimeData.json` — Combined dataset (IMO as of 27 November 2026; UN as of 15 December 2026): **201 entities** (197 States incl. State of Palestine, 3 Associate Members, EU) × **64 instruments** (4 UN Law of the Sea + 60 IMO) = **5,627 active ratifications**, **137 denunciations** (UNCLOS 1982: 173 parties, Part XI 1994: 155, Fish Stocks 1995: 96, BBNJ 2023: 137).
  - `src/data/worldMap.json` — Pre-projected Natural Earth 1 SVG geometry (176 country polygons + 34 small flag-state/island pin markers + ocean sphere + 30° graticule)
  - Official IMO workbook (`x-Status.xlsx`) is **never committed** (`*.xlsx` and `data/*.xlsx` are gitignored).
- **Automated Data Pipeline:**
  - `scripts/update_data.py` — Zero-dependency Python 3 script that downloads IMO's `x-Status.xlsx` to a temporary file outside the repo (with `--xlsx <path>` local fallback, `--xlsx-url <url>` override, and `--unmatched-out <path>`), validates ZIP + worksheet structure, parses it, deletes the temp file, and scrapes live UN Treaty Collection Chapter XXI tables (`XXI-6` UNCLOS, `XXI-6-a` Part XI, `XXI-7` Fish Stocks, `XXI-10` BBNJ). Fails loudly if download fails; never falls back silently.
  - `scripts/diff_data.py` — Compares old vs. new `maritimeData.json` and emits a Markdown changes report (as-of dates, totals before/after, per-treaty new parties/denunciations/removals, unmatched UN state names).
  - `.github/workflows/update-data.yml` — Runs on the 1st of every month at 06:00 UTC or manually via `workflow_dispatch` (optional `xlsx_url` input). If `src/data/maritimeData.json` changes, opens a pull request from branch `data-update-YYYY-MM-DD` with the diff report; never commits straight to `main`.

---

## 5. Decisions (15 Dec 2026)
- **PR-only workflow & explicit-yes merge rule:** `main` is protected; all code and data changes arrive via branches and pull requests with Cloudflare Workers preview deployments. An AI assistant may merge a PR **only** after asking `"Merge PR #<n> (<title>)?"` and receiving an explicit `yes` from the owner in chat for that specific PR (`CLAUDE.md`).
- **Cloudflare Workers preview settings in `wrangler.jsonc`:** Added `"workers_dev": false`, `"preview_urls": true`, and `"previews": {}` so `npx wrangler preview` works for branch previews and production deploys keep preview URLs turned on.
- **IMO workbook downloaded, not committed:** `data/x-Status.xlsx` removed from git and gitignored; downloaded on demand from IMO's fixed URL during data refreshes (with `--xlsx` local fallback). Verified working on both local machines and GitHub Actions runners (PR #3 refreshed UNTC data to 15 Dec 2026).
- **Security headers & strict CSP:** Implemented in `worker/index.js` (HSTS on apex only, strict CSP, `X-Robots-Tag: noindex, nofollow` on preview hosts, immutable `/assets/` cache, `must-revalidate` HTML).
- **MIT licence for code:** Added `LICENSE` (MIT, source code only; official IMO/UN depositary records remain authoritative) and linked "open-source" mentions to the GitHub repo.
- **Owner named on About & sister site link:** Added "Who runs this site" (Mohamed Shaltoot, personal project, unfunded/unaffiliated) and "How this site was built" (developed with AI tools; owner makes decisions/corrections; data from official IMO/UN depositaries) to the About page, plus a footer link to sister site SAR Globe (`sarglobe.org`).

---

## 6. Planned Next Enhancements (Backlog & Known Follow-Ups)
- **Dynamic "Updated / Verified" date (`META.updated`):** Update `src/utils/maritimeStore.js` so the top bar and footer derive their displayed date from `maritimeData.json` (`asOfUN` / `asOfIMO`) instead of a hardcoded date (`9 December 2026`).
- Add non-IMO maritime treaties such as **ILO MLC 2006** (Maritime Labour Convention) and UNCTAD/CMI instruments.
- Plain-English treaty summaries, adoption/entry-into-force years, and direct links to official IMO/UN texts.
- Additional maritime statistics: world merchant fleet tonnage % per convention, entry-into-force thresholds, regional blocs (EU, ASEAN, Paris MoU, Tokyo MoU), and monthly ratification changelog diffs.
- Methodology & "Cite this data" modal/page for academic & legal trust.
