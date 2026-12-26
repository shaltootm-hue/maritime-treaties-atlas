import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  HOME_DESCRIPTION,
  HOME_TITLE,
  HUB_TITLES,
  INFO_TITLES,
  SITE_NAME,
  SITE_ORIGIN,
  formatShortDate,
  getLatestDataDateISO,
  getStateDescription,
  getStateTitle,
  getTreatyDescription,
  getTreatyTitle,
} from '../src/utils/seoMeta.js';
import { TREATY_METADATA_OVERRIDES } from '../src/utils/treatyMetadataOverrides.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const maritimeData = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/data/maritimeData.json'), 'utf8')
);
const treatyNames = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/data/treatyNames.json'), 'utf8')
);

const CATEGORIES = [
  'UN Law of the Sea',
  'Governance',
  'Safety & Navigation',
  'Marine Environment',
  'Liability & Compensation',
  'Security, Salvage & Facilitation',
];

const PRERENDER_TYPE_LABELS = {
  S: 'State',
  A: 'IMO Associate Member',
  R: 'Regional organization',
};

function toSlug(str) {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Validate 64 <-> 64 join
const treatyNamesByIndex = new Map(treatyNames.map((t) => [t.i, t]));
if (
  maritimeData.conventions.length !== 64 ||
  treatyNames.length !== 64 ||
  treatyNamesByIndex.size !== 64
) {
  throw new Error(
    `Prerender aborted: treaty join mismatch (${maritimeData.conventions.length} vs ${treatyNames.length})`
  );
}

const PARTY_ELIGIBLE_COUNT = maritimeData.entities.filter((e) => e.t !== 'A').length;

const CONVENTIONS = maritimeData.conventions.map((c) => {
  const tn = treatyNamesByIndex.get(c.i);
  if (!tn) throw new Error(`Missing treatyNames entry for index ${c.i}`);
  let ratified = 0;
  let denounced = 0;
  for (const e of maritimeData.entities) {
    if (e.t === 'A') continue;
    const ch = e.s[c.i];
    if (ch === 'x') ratified++;
    else if (ch === 'd') denounced++;
  }
  return {
    ...c,
    short: tn.short,
    title: tn.title,
    slug: tn.slug,
    legacySlug: tn.legacySlug,
    ratified,
    denounced,
    notParty: PARTY_ELIGIBLE_COUNT - ratified - denounced,
  };
});

const ENTITIES = maritimeData.entities.map((e, idx) => {
  let ratified = 0;
  let denounced = 0;
  let unRat = 0;
  let imoRat = 0;
  for (let i = 0; i < e.s.length; i++) {
    if (e.s[i] === 'x') {
      ratified++;
      if (CONVENTIONS[i].o === 'UN') unRat++;
      else imoRat++;
    } else if (e.s[i] === 'd') {
      denounced++;
    }
  }
  return {
    idx,
    name: e.n,
    slug: toSlug(e.n),
    type: e.t,
    typeLabel: PRERENDER_TYPE_LABELS[e.t] || 'State',
    s: e.s,
    ratified,
    unRat,
    imoRat,
    denounced,
    notParty: CONVENTIONS.length - ratified - denounced,
  };
});

const uniqueStateSlugs = new Set(ENTITIES.map((e) => e.slug));
if (uniqueStateSlugs.size !== 201) {
  throw new Error(`Expected 201 unique state slugs, got ${uniqueStateSlugs.size}`);
}

const asOfIMO = maritimeData.asOfIMO;
const asOfUN = maritimeData.asOfUN;

const templatePath = path.join(DIST, 'index.html');
if (!fs.existsSync(templatePath)) {
  throw new Error('dist/index.html not found. Run `vite build` first.');
}
const templateHtml = fs.readFileSync(templatePath, 'utf8');

function writeHtmlFile(relPath, html) {
  const fullPath = path.join(DIST, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, html, 'utf8');
}

function renderShell(bodyHtml) {
  return `
<div style="max-width:64rem;margin:0 auto;padding:2rem 1.25rem;line-height:1.6;">
  <header style="padding-bottom:1rem;margin-bottom:1.5rem;border-bottom:1px solid var(--border);">
    <nav aria-label="Site navigation" style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center;font-size:0.875rem;">
      <a href="/" style="font-weight:700;color:var(--primary);text-decoration:none;">Maritime Treaties Atlas</a>
      <a href="/states/" style="color:var(--text-muted);text-decoration:underline;">All States (${ENTITIES.length})</a>
      <a href="/treaties/" style="color:var(--text-muted);text-decoration:underline;">All Treaties (${CONVENTIONS.length})</a>
      <a href="/about/" style="color:var(--text-muted);text-decoration:underline;">About</a>
      <a href="/methodology/" style="color:var(--text-muted);text-decoration:underline;">Methodology</a>
      <a href="/legal/" style="color:var(--text-muted);text-decoration:underline;">Legal Notice</a>
    </nav>
  </header>
  <main>
    ${bodyHtml}
  </main>
  <footer style="margin-top:2.5rem;padding-top:1rem;border-top:1px solid var(--border);font-size:0.875rem;color:var(--text-muted);">
    <p>Data: IMO as at ${escapeHtml(formatShortDate(asOfIMO))} · UN as at ${escapeHtml(formatShortDate(asOfUN))}. Not legal advice. The depositary record prevails.</p>
  </footer>
</div>`.trim();
}

function injectRoot(template, innerHtml) {
  const marker = '<div id="root"></div>';
  if (!template.includes(marker)) {
    throw new Error('Template dist/index.html is missing <div id="root"></div>');
  }
  return template.replace(marker, `<div id="root">${innerHtml}</div>`);
}

function serializeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function renderPage({ title, description, canonicalPath, jsonLd, bodyHtml }) {
  const canonicalUrl = `${SITE_ORIGIN}${canonicalPath}`;
  let html = templateHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  );

  if (jsonLd) {
    const ldTag = `    <script type="application/ld+json">${serializeJsonLd(jsonLd)}</script>\n  </head>`;
    html = html.replace('</head>', ldTag);
  }

  if (bodyHtml) {
    html = injectRoot(html, bodyHtml);
  }
  return html;
}

function buildBreadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${SITE_ORIGIN}${item.path}`,
    })),
  };
}

function buildHomeDatasetJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: SITE_NAME,
    description: HOME_DESCRIPTION,
    url: `${SITE_ORIGIN}/`,
    creator: {
      '@type': 'Person',
      name: 'Mohamed Shaltoot',
      url: 'https://www.linkedin.com/in/shaltootm/',
    },
    isBasedOn: [
      'https://www.imo.org/en/About/Conventions/Pages/StatusOfConventions.aspx',
      'https://treaties.un.org/Pages/Treaties.aspx?id=21&subid=A&clang=_en',
    ],
    dateModified: getLatestDataDateISO(asOfIMO, asOfUN),
  };
}

function renderStateBody(ent) {
  const isAssoc = ent.type === 'A';
  const rows = CONVENTIONS.map((c) => {
    const ch = ent.s[c.i];
    const status = isAssoc
      ? ch === 'x'
        ? 'Applies'
        : ch === 'd'
          ? 'Denounced'
          : 'Does not apply'
      : ch === 'x'
        ? 'Party'
        : ch === 'd'
          ? 'Denounced'
          : 'Not a party';
    return `<tr>
      <td style="padding:0.5rem 0.75rem;border-bottom:1px solid var(--border);"><a href="/treaty/${c.slug}/" style="color:var(--primary);text-decoration:underline;">${escapeHtml(c.short)}</a></td>
      <td style="padding:0.5rem 0.75rem;border-bottom:1px solid var(--border);white-space:nowrap;">${status}</td>
    </tr>`;
  }).join('\n');

  const countLine =
    ent.type === 'A'
      ? `${ent.ratified} of ${CONVENTIONS.length} treaties apply (${ent.imoRat} IMO, ${ent.unRat} UN); ${ent.denounced} ${ent.denounced === 1 ? 'denunciation' : 'denunciations'}.`
      : `Party to ${ent.ratified} of ${CONVENTIONS.length} treaties (${ent.imoRat} IMO, ${ent.unRat} UN); ${ent.denounced} ${ent.denounced === 1 ? 'denunciation' : 'denunciations'}.`;

  return `
<article>
  <h1 style="font-size:2rem;font-weight:700;margin:0 0 0.5rem;">${escapeHtml(ent.name)}</h1>
  <p style="margin:0 0 0.5rem;color:var(--text-muted);">${escapeHtml(ent.typeLabel)}</p>
  <p style="margin:0 0 1.5rem;">${escapeHtml(countLine)}</p>
  <table style="width:100%;border-collapse:collapse;text-align:left;">
    <thead>
      <tr>
        <th scope="col" style="padding:0.5rem 0.75rem;border-bottom:2px solid var(--border);">Treaty</th>
        <th scope="col" style="padding:0.5rem 0.75rem;border-bottom:2px solid var(--border);">Status</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
  <p style="margin-top:1.5rem;font-size:0.875rem;color:var(--text-muted);">IMO Status of Treaties, as at ${escapeHtml(asOfIMO)} · UN Treaty Collection, as at ${escapeHtml(asOfUN)}</p>
</article>`;
}

function renderTreatyBody(conv) {
  const parties = ENTITIES.filter((e) => e.type !== 'A' && e.s[conv.i] === 'x').sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const denounced = ENTITIES.filter((e) => e.type !== 'A' && e.s[conv.i] === 'd').sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const nonParties = ENTITIES.filter((e) => e.type !== 'A' && e.s[conv.i] === '.').sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const assocApplied = ENTITIES.filter((e) => e.type === 'A' && e.s[conv.i] === 'x');

  const renderStateLinks = (list) =>
    `<ul style="display:flex;flex-wrap:wrap;gap:0.5rem 1rem;list-style:none;padding:0;margin:0.5rem 0 1.5rem;">${list
      .map((e) => `<li><a href="/state/${e.slug}/" style="color:var(--primary);text-decoration:underline;">${escapeHtml(e.name)}</a></li>`)
      .join('')}</ul>`;

  const sourceLine =
    conv.o === 'UN'
      ? `UN Treaty Collection, as at ${asOfUN}`
      : `IMO Status of Treaties, as at ${asOfIMO}`;

  const assocLine =
    assocApplied.length > 0
      ? `<p style="margin:0 0 1.25rem;"><strong>Also applies to:</strong> ${assocApplied
          .map((e) => `<a href="/state/${e.slug}/" style="color:var(--primary);text-decoration:underline;">${escapeHtml(e.name)}</a>`)
          .join('; ')} (IMO Associate ${assocApplied.length === 1 ? 'Member' : 'Members'}).</p>`
      : '';

  const denouncedSection =
    denounced.length > 0
      ? `<section>
  <h2 style="font-size:1.25rem;font-weight:700;margin:1.5rem 0 0.5rem;">Denouncing States (${denounced.length})</h2>
  ${renderStateLinks(denounced)}
</section>`
      : `<section>
  <h2 style="font-size:1.25rem;font-weight:700;margin:1.5rem 0 0.5rem;">Denunciations (0)</h2>
  <p style="color:var(--text-muted);">No denunciations recorded.</p>
</section>`;

  const override = TREATY_METADATA_OVERRIDES[conv.i];
  const dateParts = [];
  if (override?.adopted) dateParts.push(`Adopted: ${override.adopted}`);
  if (override?.inForce) dateParts.push(`In force: ${override.inForce}`);
  const summaryBlock = override
    ? `${dateParts.length > 0 ? `<p style="margin:0 0 0.75rem;font-size:0.875rem;color:var(--text-muted);">${escapeHtml(dateParts.join(' · '))}</p>` : ''}
  ${override.summary ? `<p style="margin:0 0 1rem;">${escapeHtml(override.summary)}</p>` : ''}`
    : '';

  return `
<article>
  <h1 style="font-size:2rem;font-weight:700;margin:0 0 0.5rem;">${escapeHtml(conv.short)}</h1>
  <p style="margin:0 0 0.75rem;color:var(--text-muted);">${escapeHtml(conv.title)}</p>
  <p style="margin:0 0 0.5rem;font-size:0.875rem;color:var(--text-muted);">${escapeHtml(conv.c)} · ${escapeHtml(conv.o)}</p>
  ${summaryBlock}
  <p style="margin:0 0 1rem;">${conv.ratified} ${conv.ratified === 1 ? 'party' : 'parties'}, ${conv.denounced} denounced, ${conv.notParty} not a party (out of ${PARTY_ELIGIBLE_COUNT} States and regional organizations tracked).</p>
  <p style="margin:0 0 1rem;font-size:0.9375rem;color:var(--text-muted);">This page lists parties (States and organizations bound by the treaty). Signature alone does not make a State a party, so signatories are not counted.</p>
  ${assocLine}
  <section>
    <h2 style="font-size:1.25rem;font-weight:700;margin:1.5rem 0 0.5rem;">Parties (${parties.length})</h2>
    ${parties.length > 0 ? renderStateLinks(parties) : '<p style="color:var(--text-muted);">No parties recorded.</p>'}
  </section>
  ${denouncedSection}
  <section style="margin-top:1.5rem;">
    <details>
      <summary style="cursor:pointer;font-weight:700;">Not a party (${nonParties.length})</summary>
      ${renderStateLinks(nonParties)}
    </details>
  </section>
  <p style="margin-top:1.5rem;font-size:0.875rem;color:var(--text-muted);">${escapeHtml(sourceLine)}</p>
</article>`;
}

function renderStatesHubBody() {
  const sorted = [...ENTITIES].sort((a, b) => a.name.localeCompare(b.name));
  const groups = new Map();
  for (const e of sorted) {
    const letter = e.name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .charAt(0)
      .toUpperCase();
    if (!groups.has(letter)) groups.set(letter, []);
    groups.get(letter).push(e);
  }
  const sections = [...groups.entries()]
    .map(
      ([letter, list]) => `<section style="margin-bottom:1.5rem;">
  <h2 style="font-size:1.125rem;font-weight:700;margin:0 0 0.5rem;border-bottom:1px solid var(--border);padding-bottom:0.25rem;">${escapeHtml(letter)}</h2>
  <ul style="display:flex;flex-wrap:wrap;gap:0.5rem 1.25rem;list-style:none;padding:0;margin:0;">
    ${list
      .map(
        (e) =>
          `<li><a href="/state/${e.slug}/" style="color:var(--primary);text-decoration:underline;">${escapeHtml(e.name)}</a> <span style="font-size:0.8125rem;color:var(--text-muted);">(${e.ratified}/${CONVENTIONS.length})</span></li>`
      )
      .join('')}
  </ul>
</section>`
    )
    .join('\n');

  return `
<article>
  <h1 style="font-size:2rem;font-weight:700;margin:0 0 0.5rem;">All States and entities</h1>
  <p style="margin:0 0 1.5rem;color:var(--text-muted);">Maritime treaty participation status across ${ENTITIES.length} States, IMO Associate Members, and regional organizations.</p>
  ${sections}
</article>`;
}

function renderTreatiesHubBody() {
  const sections = CATEGORIES.map((cat) => {
    const list = CONVENTIONS.filter((c) => c.c === cat);
    return `<section style="margin-bottom:1.75rem;">
  <h2 style="font-size:1.25rem;font-weight:700;margin:0 0 0.5rem;border-bottom:1px solid var(--border);padding-bottom:0.25rem;">${escapeHtml(cat)} (${list.length})</h2>
  <ul style="list-style:none;padding:0;margin:0;display:grid;gap:0.5rem;">
    ${list
      .map(
        (c) =>
          `<li><a href="/treaty/${c.slug}/" style="color:var(--primary);font-weight:600;text-decoration:underline;">${escapeHtml(c.short)}</a> <span style="font-size:0.875rem;color:var(--text-muted);">— ${c.ratified} ${c.ratified === 1 ? 'party' : 'parties'}${c.denounced > 0 ? `, ${c.denounced} denounced` : ''}</span></li>`
      )
      .join('')}
  </ul>
</section>`;
  }).join('\n');

  return `
<article>
  <h1 style="font-size:2rem;font-weight:700;margin:0 0 0.5rem;">All 64 maritime treaties</h1>
  <p style="margin:0 0 1.5rem;color:var(--text-muted);">60 IMO conventions, protocols, and amendments plus 4 UN Law of the Sea instruments.</p>
  ${sections}
</article>`;
}

function renderAboutBody() {
  return `
<article>
  <h1 style="font-size:2rem;font-weight:700;margin:0 0 1rem;">About the Maritime Treaties Atlas</h1>
  <section style="margin-bottom:1.5rem;">
    <h2 style="font-size:1.25rem;font-weight:700;">Overview</h2>
    <p>The Maritime Treaties Atlas is an independent, open-access reference archive that maps, indexes, and compares international maritime treaty participation across 201 states and entities.</p>
  </section>
  <section style="margin-bottom:1.5rem;">
    <h2 style="font-size:1.25rem;font-weight:700;">Why This Archive Exists</h2>
    <p>International maritime law is governed by a complex web of conventions, protocols, and amendments spanning the International Maritime Organization (IMO) and the United Nations. While official depositary records are publicly available, they are frequently distributed across dense PDFs, spreadsheets, and legacy portals that make cross-state comparison and historical tracking difficult. The Atlas brings these records into a single, verifiable workspace.</p>
  </section>
  <section style="margin-bottom:1.5rem;">
    <h2 style="font-size:1.25rem;font-weight:700;">Scope of Coverage</h2>
    <p>The database currently tracks 64 core international instruments, including United Nations Law of the Sea agreements (UNCLOS 1982, the 1994 Part XI Implementation Agreement, the 1995 UN Fish Stocks Agreement, and the BBNJ Agreement 2023) alongside 60 multilateral IMO conventions and protocols covering maritime safety, search and rescue, marine environment protection, and liability and compensation.</p>
  </section>
  <section style="margin-bottom:1.5rem;">
    <h2 style="font-size:1.25rem;font-weight:700;">Who runs this site</h2>
    <p>The Maritime Treaties Atlas is a personal project by Mohamed Shaltoot (LinkedIn: <a href="https://www.linkedin.com/in/shaltootm/" target="_blank" rel="noopener noreferrer" style="color:var(--primary);text-decoration:underline;">https://www.linkedin.com/in/shaltootm/</a>). It is not funded by anyone and is not affiliated with the IMO, the United Nations, or any government or organization.</p>
    <p>General contact: <a href="mailto:contact@maritimetreaties.org" style="color:var(--primary);text-decoration:underline;">contact@maritimetreaties.org</a>. To report a data error: <a href="mailto:corrections@maritimetreaties.org" style="color:var(--primary);text-decoration:underline;">corrections@maritimetreaties.org</a>.</p>
  </section>
  <section>
    <h2 style="font-size:1.25rem;font-weight:700;">How this site was built</h2>
    <p>The site was developed with the help of AI tools: Claude (by Anthropic), and Gemini and Antigravity (by Google). Decisions, sources and corrections are the owner's. All treaty data comes from the official depositary records of the IMO and the United Nations, not from the AI.</p>
  </section>
</article>`;
}

function renderMethodologyBody() {
  return `
<article>
  <h1 style="font-size:2rem;font-weight:700;margin:0 0 1rem;">Data Sources &amp; Methodology</h1>
  <section style="margin-bottom:1.5rem;">
    <h2 style="font-size:1.25rem;font-weight:700;">Primary Public Depositary Sources</h2>
    <p>Every ratification, accession, and denunciation displayed in the Maritime Treaties Atlas is compiled from publicly available treaty depositary records—specifically the IMO Status of Treaties, IMO depositary circulars, the UN Division for Ocean Affairs and the Law of the Sea (DOALOS), and the United Nations Treaty Collection (UNTC).</p>
  </section>
  <section style="margin-bottom:1.5rem;">
    <h2 style="font-size:1.25rem;font-weight:700;">Status Classifications</h2>
    <ul>
      <li><strong>Active Party:</strong> The state or entity has deposited an instrument of ratification, acceptance, approval, accession, or succession.</li>
      <li><strong>Denounced:</strong> The state was previously a party to the instrument and has formally deposited an instrument of denunciation.</li>
      <li><strong>Non-Party:</strong> No active instrument of binding consent is recorded with the depositary. Signatories that have not yet ratified are not counted as Active Parties.</li>
    </ul>
  </section>
  <section style="margin-bottom:1.5rem;">
    <h2 style="font-size:1.25rem;font-weight:700;">Updates &amp; Corrections</h2>
    <p>Data as at ${escapeHtml(asOfIMO)} (IMO) and ${escapeHtml(asOfUN)} (UN). Because treaty statuses change continuously, please verify critical standings directly against the official depositary.</p>
    <p>To report an error, email <a href="mailto:corrections@maritimetreaties.org" style="color:var(--primary);text-decoration:underline;">corrections@maritimetreaties.org</a> with the source (depositary notification or official page). The official depositary record always prevails.</p>
  </section>
  <section>
    <h2 style="font-size:1.25rem;font-weight:700;">Suggested Citation</h2>
    <p><code>Maritime Treaties Atlas (2026), https://maritimetreaties.org, data as at ${escapeHtml(asOfIMO)} (IMO) and ${escapeHtml(asOfUN)} (UN).</code></p>
  </section>
</article>`;
}

function renderLegalBody() {
  return `
<article>
  <h1 style="font-size:2rem;font-weight:700;margin:0 0 1rem;">Legal Notice, Disclaimer &amp; Privacy</h1>
  <section style="margin-bottom:1.5rem;">
    <h2 style="font-size:1.25rem;font-weight:700;">1. No Affiliation (Independent &amp; Unofficial)</h2>
    <p>This website is an independent, unofficial publication. It is not affiliated with, endorsed by, or connected to the International Maritime Organization (IMO), the United Nations, or any government or organization.</p>
  </section>
  <section style="margin-bottom:1.5rem;">
    <h2 style="font-size:1.25rem;font-weight:700;">2. Informational Purpose Only (No Legal Advice)</h2>
    <p>All maps, state dossiers, comparison tables, and CSV exports on this website are provided strictly for general informational, academic, and research purposes. Nothing on this site constitutes legal advice.</p>
  </section>
  <section style="margin-bottom:1.5rem;">
    <h2 style="font-size:1.25rem;font-weight:700;">3. Official Depositary Precedence</h2>
    <p>The authoritative legal record always rests exclusively with the official treaty depositary (the Secretary-General of the IMO or the Secretary-General of the United Nations).</p>
  </section>
  <section style="margin-bottom:1.5rem;">
    <h2 style="font-size:1.25rem;font-weight:700;">4. Open Data &amp; Attribution</h2>
    <p>Underlying treaty ratification facts are matters of public international record. Suggested attribution: <code>Maritime Treaties Atlas (2026), https://maritimetreaties.org, data as at ${escapeHtml(asOfIMO)} (IMO) and ${escapeHtml(asOfUN)} (UN).</code></p>
  </section>
  <section style="margin-bottom:1.5rem;">
    <h2 style="font-size:1.25rem;font-weight:700;">5. Privacy Notice</h2>
    <p>The Maritime Treaties Atlas does not require user accounts, does not sell personal data, and does not use third-party advertising trackers.</p>
  </section>
  <section>
    <h2 style="font-size:1.25rem;font-weight:700;">6. Corrections</h2>
    <p>To report an error, email <a href="mailto:corrections@maritimetreaties.org" style="color:var(--primary);text-decoration:underline;">corrections@maritimetreaties.org</a> with the source (depositary notification or official page). The official depositary record always prevails.</p>
  </section>
</article>`;
}

const FEATURED_HOME_TREATY_INDICES = [0, 3, 6, 32, 18, 20, 61, 63];

function renderHomeBody() {
  const featuredLinks = FEATURED_HOME_TREATY_INDICES.map((idx) => CONVENTIONS[idx])
    .filter(Boolean)
    .map(
      (c) =>
        `<li><a href="/treaty/${c.slug}/" style="color:var(--primary);text-decoration:underline;font-weight:600;">${escapeHtml(c.short)}</a> <span style="font-size:0.875rem;color:var(--text-muted);">(${c.ratified} ${c.ratified === 1 ? 'party' : 'parties'})</span></li>`
    )
    .join('\n');

  return `
<article>
  <h1 style="font-size:2rem;font-weight:700;margin:0 0 0.75rem;">Maritime Treaties Atlas</h1>
  <p style="margin:0 0 1.25rem;">Independent, open-access reference archive mapping and comparing ratification and denunciation status across 64 international maritime treaties (60 IMO instruments and 4 UN Law of the Sea agreements) and 201 States and entities.</p>
  <p style="margin:0 0 1.5rem;display:flex;flex-wrap:wrap;gap:1rem;">
    <a href="/states/" style="color:var(--primary);font-weight:700;text-decoration:underline;">Browse all 201 States and entities</a>
    <a href="/treaties/" style="color:var(--primary);font-weight:700;text-decoration:underline;">Browse all 64 maritime treaties</a>
  </p>
  <section>
    <h2 style="font-size:1.25rem;font-weight:700;margin:0 0 0.5rem;">Key maritime treaties</h2>
    <ul style="list-style:none;padding:0;margin:0;display:grid;gap:0.5rem;">
      ${featuredLinks}
    </ul>
  </section>
</article>`;
}

let generatedCount = 0;

// Home page (dist/index.html) with Dataset JSON-LD and crawlable links
writeHtmlFile(
  'index.html',
  renderPage({
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    canonicalPath: '/',
    jsonLd: buildHomeDatasetJsonLd(),
    bodyHtml: renderShell(renderHomeBody()),
  })
);
generatedCount++;

// 201 State pages
for (const ent of ENTITIES) {
  const canonicalPath = `/state/${ent.slug}/`;
  const description = getStateDescription(ent);
  if (description.length > 300) {
    throw new Error(`State description > 300 chars for ${ent.name} (${description.length})`);
  }
  const html = renderPage({
    title: getStateTitle(ent.name),
    description,
    canonicalPath,
    jsonLd: buildBreadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'States', path: '/states/' },
      { name: ent.name, path: canonicalPath },
    ]),
    bodyHtml: renderShell(renderStateBody(ent)),
  });
  writeHtmlFile(path.join('state', ent.slug, 'index.html'), html);
  generatedCount++;
}

// 64 Treaty pages
for (const conv of CONVENTIONS) {
  const canonicalPath = `/treaty/${conv.slug}/`;
  const description = getTreatyDescription(conv, asOfIMO, asOfUN);
  if (description.length > 300) {
    throw new Error(`Treaty description > 300 chars for ${conv.short} (${description.length})`);
  }
  const html = renderPage({
    title: getTreatyTitle(conv.short),
    description,
    canonicalPath,
    jsonLd: buildBreadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Treaties', path: '/treaties/' },
      { name: conv.short, path: canonicalPath },
    ]),
    bodyHtml: renderShell(renderTreatyBody(conv)),
  });
  writeHtmlFile(path.join('treaty', conv.slug, 'index.html'), html);
  generatedCount++;
}

// 2 Hub pages
writeHtmlFile(
  path.join('states', 'index.html'),
  renderPage({
    title: HUB_TITLES.states,
    description:
      'Browse maritime treaty ratification and denunciation status for all 201 States, IMO Associate Members, and regional organizations tracked in the Maritime Treaties Atlas.',
    canonicalPath: '/states/',
    bodyHtml: renderShell(renderStatesHubBody()),
  })
);
generatedCount++;

writeHtmlFile(
  path.join('treaties', 'index.html'),
  renderPage({
    title: HUB_TITLES.treaties,
    description:
      'Browse all 64 international maritime treaties tracked in the Maritime Treaties Atlas: 60 IMO instruments and 4 UN Law of the Sea agreements.',
    canonicalPath: '/treaties/',
    bodyHtml: renderShell(renderTreatiesHubBody()),
  })
);
generatedCount++;

// 3 Info pages
writeHtmlFile(
  path.join('about', 'index.html'),
  renderPage({
    title: INFO_TITLES.about,
    description:
      'About the Maritime Treaties Atlas, an independent open-access archive of international maritime treaty participation across 201 States and entities.',
    canonicalPath: '/about/',
    bodyHtml: renderShell(renderAboutBody()),
  })
);
generatedCount++;

writeHtmlFile(
  path.join('methodology', 'index.html'),
  renderPage({
    title: INFO_TITLES.methodology,
    description:
      'Data sources, status definitions, update schedule, and citation guidance for the Maritime Treaties Atlas.',
    canonicalPath: '/methodology/',
    bodyHtml: renderShell(renderMethodologyBody()),
  })
);
generatedCount++;

writeHtmlFile(
  path.join('legal', 'index.html'),
  renderPage({
    title: INFO_TITLES.legal,
    description:
      'Legal notice, non-affiliation statement, depositary precedence disclaimer, attribution, and privacy notice for the Maritime Treaties Atlas.',
    canonicalPath: '/legal/',
    bodyHtml: renderShell(renderLegalBody()),
  })
);
generatedCount++;

// Generate dist/sitemap.xml (271 URLs; no ?view= URLs)
const dataLastMod = getLatestDataDateISO(asOfIMO, asOfUN);
const buildLastMod = new Date().toISOString().slice(0, 10);

const sitemapEntries = [
  { path: '/', lastmod: dataLastMod },
  { path: '/states/', lastmod: dataLastMod },
  { path: '/treaties/', lastmod: dataLastMod },
  ...ENTITIES.map((e) => ({ path: `/state/${e.slug}/`, lastmod: dataLastMod })),
  ...CONVENTIONS.map((c) => ({ path: `/treaty/${c.slug}/`, lastmod: dataLastMod })),
  { path: '/about/', lastmod: buildLastMod },
  { path: '/methodology/', lastmod: buildLastMod },
  { path: '/legal/', lastmod: buildLastMod },
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map(
    (entry) => `  <url>
    <loc>${SITE_ORIGIN}${entry.path}</loc>
    <lastmod>${entry.lastmod}</lastmod>
  </url>`
  )
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemapXml, 'utf8');

console.log(
  `Prerendered ${generatedCount} pages (${ENTITIES.length} states, ${CONVENTIONS.length} treaties, 2 hubs, 3 info pages, 1 home) + sitemap.xml (${sitemapEntries.length} URLs)`
);
