# Maritime Treaties Atlas

An independent, open-source web platform and world atlas for exploring the ratification and denunciation status of **64 international maritime treaties** across **201 states and entities** ([maritimetreaties.org](https://maritimetreaties.org)):

- **60 IMO Conventions, Protocols & Amendments** (from IMO's official Status of Treaties workbook, `x-Status.xlsx`)
- **4 UN Law of the Sea Treaties** (from the UN Treaty Collection, Chapter XXI):
  - **UNCLOS 1982** (United Nations Convention on the Law of the Sea)
  - **UNCLOS Part XI Agreement 1994**
  - **UN Fish Stocks Agreement 1995**
  - **BBNJ Agreement (2023)** (in force 2026)

## Features

- **World Map**: Natural Earth choropleth map with **By Convention** mode (Ratified / Denounced / Not Party) and **Coverage Heatmap** mode, pan & zoom, region quick-zoom, and 34 clickable pins for small flag states & island nations.
- **States Explorer**: Search, sort, and inspect any state's 6-domain treaty coverage and full ratification profile.
- **Conventions Explorer**: Filter by agency (`UN` vs `IMO`) or domain and browse Contracting Parties, Denunciations, and Non-Parties.
- **Compare States**: Side-by-side comparison of up to 5 states with curated maritime presets and a *Differences Only* filter.
- **Interactive Matrix**: Filterable sticky-column grid replacing the 60-column Excel sheet.
- **Analytics & Cross-Treaty Query Builder**: Combine UNCLOS, BBNJ, and IMO rules (Must Ratify / Exclude / Denounced) and export any slice to CSV.

---

## URL Structure & Pre-rendered Static Pages

Every State/entity and every treaty has its own pre-rendered static HTML page with real content, canonical URL, Open Graph/Twitter metadata, and JSON-LD, while the interactive React app hydrates seamlessly on top:

- `/state/<slug>/` — 201 State/entity pages (accent-folded slugs, e.g. `/state/turkiye/`, `/state/egypt/`)
- `/treaty/<slug>/` — 64 treaty pages (e.g. `/treaty/unclos-1982/`, `/treaty/solas-1974/`)
- `/states/` and `/treaties/` — crawlable A–Z and category hub pages
- `/about/`, `/methodology/`, `/legal/` — institutional reference pages
- `/?view=map|compare|matrix|analytics` — interactive analytical workspaces (legacy `?view=…&treaty=<legacy>` and `?state=t-rkiye` links remain supported)

Treaty display names, official titles, and slugs live in [`src/data/treatyNames.json`](./src/data/treatyNames.json) and are joined by index with `src/data/maritimeData.json`. All displayed "as at" dates across the header, footer, and citations are derived automatically from `asOfIMO` and `asOfUN` in `maritimeData.json`.

---

## Hosting & Deployment (Cloudflare Workers)

The site runs on **Cloudflare Workers** using Static Assets with a Worker entrypoint (`worker/index.js`) configured in [`wrangler.jsonc`](./wrangler.jsonc):

- **Build command:** `npm run build` (`vite build && node scripts/prerender.mjs` — compiles the app, pre-renders 271 static HTML pages into `dist/`, and generates `dist/sitemap.xml`)
- **Worker entrypoint:** `worker/index.js` — handles `http:` / `www` → `https://maritimetreaties.org` 301 redirects, 301 legacy treaty slug and trailing-slash redirects, real 404 pages for unknown `/state/*` or `/treaty/*` routes, security headers & Content-Security-Policy, `X-Robots-Tag: noindex, nofollow` on non-apex preview hosts, and cache headers (`must-revalidate` for HTML, immutable 1-year caching for `/assets/`).
- **Custom domains:** `maritimetreaties.org` and `www.maritimetreaties.org`
- **Cloudflare Workers Builds (GitHub integration):**
  - `main` is protected — all changes go through a branch and pull request.
  - Every non-`main` branch automatically gets a preview deployment at `https://<branch>-maritime-treaties-atlas.shaltootm.workers.dev`.
  - After reviewing the preview, the owner merges the PR into `main`, which automatically deploys to production (`https://maritimetreaties.org`).

---

## Updating Data (Manual Workbook + Pull Request Workflow)

IMO's `x-Status.xlsx` workbook is **never committed** to this repository and no code downloads it automatically. Each month:

1. The owner downloads the IMO Status of Treaties workbook (`x-Status.xlsx`) by hand and gives its local file path to the coding agent.
2. On a new branch, the agent runs the update script against that local file (which validates the workbook, parses it, and fetches the latest UN Treaty Collection Chapter XXI tables) and generates a Markdown changes report:
   ```bash
   python3 scripts/update_data.py --xlsx /path/to/x-Status.xlsx
   python3 scripts/diff_data.py <old-maritimeData.json> src/data/maritimeData.json > changes.md
   ```
3. The agent opens a pull request with the changes report.
4. Claude reviews the pull request and preview.
5. The owner approves and merges.

---

## Local Development

```bash
npm ci
npm run dev      # local Vite dev server
npm run build    # production build + prerender 271 static pages + sitemap.xml into dist/
```

## Licence & Attribution

The source code in this repository is licensed under the **MIT License** (see [`LICENSE`](./LICENSE)). Treaty status data is compiled from public depositary records of the IMO and the United Nations, which remain authoritative. To report an error, email `corrections@maritimetreaties.org`.
