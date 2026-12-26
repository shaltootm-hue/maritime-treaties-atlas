# CLAUDE.md — Maritime Treaties Atlas

Read this file and PROJECT_MEMORY.md before changing anything.

## What this is
Maritime Treaties Atlas (https://maritimetreaties.org): a free, independent, read-only website showing the
ratification and denunciation status of 64 maritime treaties (60 IMO instruments + UNCLOS 1982, the 1994
Part XI Agreement, the 1995 Fish Stocks Agreement and the BBNJ Agreement) across 201 States and entities.
Run by Mohamed Shaltoot in a personal capacity. Not affiliated with IMO, the UN, any government or organization.
The owner has no coding background: explain changes in plain language in every PR description.

## How work is done (non-negotiable)
- Never push to `main`. `main` is protected: every change goes on a new branch and a pull request.
  The owner reviews the preview. Merge only after the owner has explicitly said yes in chat for that
  specific pull request.
- One commit per item, with a clear message. Tests/build must pass (`npm run build`).
- Every push to `main` deploys to production (Cloudflare Workers Builds). Every other branch gets a
  preview build at `<branch>-maritime-treaties-atlas.shaltootm.workers.dev`. Post that URL in the PR.
- When something important changes (structure, data flow, decisions), update PROJECT_MEMORY.md in the same PR.

## Data rules
- Sources: IMO Status of Treaties workbook (`x-Status.xlsx`, downloaded by hand by the owner each month and never committed) and the UN Treaty Collection, Chapter XXI. No code may download from IMO. The official depositary record always prevails.
- Signatories that have not ratified are not parties. Do not add "signed" statuses unless the owner asks.
- Never commit downloaded official source files (spreadsheets, PDFs), secrets or tokens.
- Monthly data routine: the owner downloads the workbook and gives its local path to the coding agent; the agent runs `scripts/update_data.py --xlsx <path>` and `scripts/diff_data.py` on a branch and opens a PR with the changes report; Claude reviews; the owner approves. Never commit data straight to `main`.
- Every figure shown should carry its source and "as of" date.
- Treaty display names live in `src/data/treatyNames.json` and are owner-approved; do not change them without the owner's OK.

## Writing rules for public text
- Plain, neutral language. No legal advice; point to the depositary for authoritative status.
- Neutral on disputes: describe, never take a side; no territorial labels; use "The Gulf".
- Use correct instrument names and dates (e.g. "BBNJ Agreement (2023)", in force 2026).

## Tech
Vite 6 + React 19 + Tailwind CSS v4. `scripts/prerender.mjs` generates 271 static HTML pages and `dist/sitemap.xml` after `vite build`. `worker/index.js` (redirects, 404s + headers) in front of static assets (`wrangler.jsonc`). Data: `src/data/maritimeData.json` built by `scripts/update_data.py`, joined by index with `src/data/treatyNames.json`.
