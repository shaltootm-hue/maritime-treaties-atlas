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
