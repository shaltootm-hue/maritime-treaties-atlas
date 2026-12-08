# Maritime Treaties Atlas

An interactive web platform and world atlas for exploring the ratification and denunciation status of **64 international maritime treaties** across **201 states and entities**:

- **60 IMO Conventions, Protocols & Amendments** (from IMO's official `x-Status.xlsx`)
- **4 UN Law of the Sea Treaties** (live from the UN Treaty Collection, Chapter XXI):
  - **UNCLOS 1982** (United Nations Convention on the Law of the Sea)
  - **UNCLOS Part XI Agreement 1994**
  - **UN Fish Stocks Agreement 1995**
  - **BBNJ Agreement 2023** (High Seas Treaty)

## Features

- **World Map**: Natural Earth choropleth map with **By Convention** mode (Ratified / Denounced / Not Party) and **Coverage Heatmap** mode, pan & zoom, region quick-zoom, and 34 clickable pins for small flag states & island nations.
- **States Explorer**: Search, sort, and inspect any state's 6-domain treaty coverage and full ratification profile.
- **Conventions Explorer**: Filter by agency (`UN` vs `IMO`) or domain and browse Contracting Parties, Denunciations, and Non-Parties.
- **Compare States**: Side-by-side comparison of up to 5 states with curated maritime presets and a *Differences Only* filter.
- **Interactive Matrix**: Filterable sticky-column grid replacing the 60-column Excel sheet.
- **Analytics & Cross-Treaty Query Builder**: Combine UNCLOS, BBNJ, and IMO rules (Must Ratify / Exclude / Denounced) and export any slice to CSV.

---

## Publishing on Cloudflare Pages (One-Time Setup)

1. Log into the [Cloudflare Dashboard](https://dash.cloudflare.com/) and go to **Workers & Pages**.
2. Click **Create** → **Pages** → **Connect to Git**.
3. Select this repository (`maritime-treaties-atlas`).
4. Enter these build settings:
   - **Framework preset**: `Vite` (or `None`)
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
5. Click **Save and Deploy**. Cloudflare will publish your site automatically on every future update.

---

## Updating Data (No Coding Required)

Whenever IMO releases a new `x-Status.xlsx`:

1. Open the `data/` folder in this GitHub repository.
2. Upload the new file named `x-Status.xlsx` (replacing the existing one) and commit directly on GitHub.
3. The included **GitHub Action** (`Update Maritime Treaties Data`) automatically parses the Excel sheet, pulls the latest UNCLOS / BBNJ status from `treaties.un.org`, commits the refreshed dataset, and triggers Cloudflare Pages to redeploy your live site.
