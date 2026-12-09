# Maritime Treaties Atlas — Project Memory & Context

> Use this document at the start of any new session to pick up immediately with full context.

## 1. Project Mission & Audience
- **Goal:** Replace IMO's static downloadable Excel spreadsheet with a visually distinctive, fast, interactive public web platform where anyone can explore, compare, query, and export ratification and denunciation status of international maritime treaties by state.
- **Audience:** Mixed — maritime lawyers & compliance officers, shipping companies, flag & port state authorities, students/researchers, and the general public. Design follows **progressive disclosure** (calm, scannable first glance; deep analytical tools one click away).
- **Founder workflow:** The owner has no coding experience and relies on the AI assistant to write, verify, and push code via the GitHub connector. Keep updates zero-code wherever possible.

---

## 2. Live Infrastructure & Repositories
- **GitHub Repository:** `https://github.com/shaltootm-hue/maritime-treaties-atlas` (branch `main`, public, attached to project)
- **Production Domain:** `https://maritimetreaties.org` (`www.maritimetreaties.org` permanently 301-redirects to apex)
- **Hosting / Deployment:** **Cloudflare Workers (Static Assets + Worker entrypoint)** connected to GitHub `main`
  - Config file: [`wrangler.jsonc`](./wrangler.jsonc) (`main = "./worker/index.js"`, `assets.directory = "./dist"`, `not_found_handling = "single-page-application"`, `run_worker_first = true`, custom domain routes for `maritimetreaties.org` and `www.maritimetreaties.org`)
  - Build command: `npm run build`
  - Deploy command: `npx wrangler deploy`
  - Every push to `main` auto-deploys to `https://maritimetreaties.org`.
- **Google Drive Source Folder:** `IMO Conventions Ratification status/` (Folder ID: `1Ig1sskZi3X22zvw7_TWM5HyH068eQQBR`, file `x-Status (1).xlsx` ID: `1hHtb7eXpLxs2VqREHo7q794IvKXLvqlC`)

---

## 3. Agreed Visual Identity & UX Decisions
- **Brand Direction:** **Admiralty Chart & Buoy Vermilion** (*The Economist* × British Admiralty Nautical Charts) — sharp editorial hairlines (`rounded-xs` / square corners, `2px` broadsheet rules, hydrographic chart grid, London/IMO & New York/UN coordinate stamps). Avoid generic rounded SaaS cards or purple/neon tropes.
- **Color Tokens (`src/index.css`):**
  - Day (Vellum — Default): Canvas `#F4F1EA`, Surface `#FAF8F3`, Ink/Masthead `#091B2A`, Buoy Vermilion accent `#C83E2B`, Chartroom Teal (Ratified) `#0E6B64`, Signal Ochre (Denounced) `#B4690E`, Ocean `#E5ECF0`.
  - Dark (Night Bridge): Canvas `#07131E`, Surface `#0C1E2E`, Illuminated Buoy Red `#E0523D`, Teal `#22A89C`, Ochre `#E0912B`.
- **Typography:** `Newsreader` (editorial serif for headlines, masthead, big stats), `Inter` (UI & tables), `JetBrains Mono` (coordinates, edition datelines, tabular numbers).
- **First-Screen Layout:** **Concept B — Editorial Briefing + Live Atlas**
  - Top Admiralty masthead (`#091B2A` with `3px` Buoy Vermilion bottom border) + edition dateline + navigation (`Atlas`, `States`, `Conventions`, `Compare`, `Matrix`, `Query & Stats`) + **Share** (Copy Deep Link) + **CSV** + Theme toggle.
  - Editorial briefing hero with **Universal Instant Search** (searches all 201 states & 64 treaties simultaneously).
  - **3-Column Broadsheet Insight Strip** (UNCLOS 1982: 172 parties; BBNJ High Seas 2023: 119 parties; CLC 1969: 80 denunciations) wired directly to the live map.
- **Interactive Atlas UX (`?view=map`):**
  - Launches with **no state pre-selected** (`mapEntityIdx = null`) so the world map opens cleanly at **100% full width** (`lg:col-span-12`) with no highlighted country and the `Inspect a state...` toolbar selector showing its placeholder.
  - The right-hand **State Inspector** (`lg:col-span-4`, sharp `1px` hairline borders, zero rounded corners, zero drop shadows) opens **on demand** when clicking a country/pin, picking a state in `Inspect a state...`, or opening an explicit deep link (`&state=<slug>`).
  - Dismissing the inspector via its top-right `×` button (`aria-label="Close state inspector"`), pressing `Escape`, or clicking empty ocean background resets selection to `null`, removes `&state=` from the URL, and restores the full-width map.
  - **Safeguard for `STATES` tab (`?view=states`):** Retains a valid fallback state (Norway) when opened without `&state=` so the dossier view never renders empty.
- **Shareable Deep-Link URLs:** Synced via `URLSearchParams` (`?view=map|states|conventions|compare|matrix|analytics`, `&mode=convention|heatmap`, `&treaty=<slug>`, `&state=<slug>` omitted on `?view=map` when no state is selected, `&compare=...`).

---

## 4. Tech Stack & Architecture
- **Frontend:** Vite 6 + React 19 + Tailwind CSS v4 (`@tailwindcss/vite`) + `lucide-react`
- **Data Files:**
  - `data/x-Status.xlsx` — Official IMO Status of Treaties workbook (as at 27 November 2026)
  - `src/data/maritimeData.json` — Combined dataset: **201 entities** (197 States incl. State of Palestine, 3 Associate Members, EU) × **64 instruments** (4 UN Law of the Sea + 60 IMO) = 5,608 active ratifications, 137 denunciations
  - `src/data/worldMap.json` — Pre-projected Natural Earth 1 SVG geometry (176 country polygons + 34 small flag-state/island pin markers + ocean sphere + 30° graticule)
- **Automated Data Pipeline:**
  - `scripts/update_data.py` — Zero-dependency Python 3 script parsing `data/x-Status.xlsx` and scraping live UN Treaty Collection Chapter XXI tables (`XXI-6` UNCLOS, `XXI-6-a` Part XI, `XXI-7` Fish Stocks, `XXI-10` BBNJ).
  - `.github/workflows/update-data.yml` — Runs automatically when `data/x-Status.xlsx` is updated on GitHub, on the 1st of every month, or manually via `workflow_dispatch`.

---

## 5. Planned Next Enhancements (Backlog)
- Add non-IMO maritime treaties such as **ILO MLC 2006** (Maritime Labour Convention) and UNCTAD/CMI instruments.
- Plain-English treaty summaries, adoption/entry-into-force years, and direct links to official IMO/UN texts.
- Additional maritime statistics: world merchant fleet tonnage % per convention, entry-into-force thresholds, regional blocs (EU, ASEAN, Paris MoU, Tokyo MoU), and monthly ratification changelog diffs.
- Methodology & "Cite this data" modal/page for academic & legal trust.
