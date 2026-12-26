import rawData from '../data/maritimeData.json';
import treatyNames from '../data/treatyNames.json';
import { formatShortDate } from './seoMeta';
import { TREATY_METADATA_OVERRIDES } from './treatyMetadataOverrides.js';

export const CATEGORIES = [
  'UN Law of the Sea',
  'Governance',
  'Safety & Navigation',
  'Marine Environment',
  'Liability & Compensation',
  'Security, Salvage & Facilitation',
];

export const CAT_COLORS = {
  'UN Law of the Sea': 'var(--cat-un)',
  'Governance': 'var(--cat-gov)',
  'Safety & Navigation': 'var(--cat-safety)',
  'Marine Environment': 'var(--cat-env)',
  'Liability & Compensation': 'var(--cat-liab)',
  'Security, Salvage & Facilitation': 'var(--cat-sec)',
};

export const TYPE_LABELS = {
  S: 'State',
  A: 'Associate Member',
  R: 'Regional Organization',
};

export const COMPARE_PRESETS = [
  { label: 'Major Flag States', names: ['Panama', 'Liberia', 'Marshall Islands', 'Singapore', 'Malta'] },
  { label: 'Top Ratifiers', names: ['France', 'Norway', 'Denmark', 'Netherlands (Kingdom of)', 'Sweden'] },
  { label: 'Major Economies', names: ['China', 'United States', 'Japan', 'Greece', 'United Kingdom'] },
  { label: 'Nordic States', names: ['Norway', 'Denmark', 'Sweden', 'Finland', 'Iceland'] },
];

export const REGIONS = [
  { id: 'world', label: 'World', k: 1, tx: 0, ty: 0 },
  { id: 'europe', label: 'Europe & Med', k: 2.8, tx: -980, ty: -140 },
  { id: 'asia', label: 'Asia-Pacific', k: 2.1, tx: -920, ty: -180 },
  { id: 'americas', label: 'Americas', k: 1.7, tx: -120, ty: -90 },
  { id: 'africa', label: 'Africa & ME', k: 2.0, tx: -580, ty: -230 },
  { id: 'carib', label: 'Caribbean', k: 4.2, tx: -860, ty: -630 },
];

export const META = {
  asOfIMO: rawData.asOfIMO,
  asOfUN: rawData.asOfUN,
  asOfIMOShort: formatShortDate(rawData.asOfIMO),
  asOfUNShort: formatShortDate(rawData.asOfUN),
  dataDatesShort: `Data: IMO as at ${formatShortDate(rawData.asOfIMO)} · UN as at ${formatShortDate(rawData.asOfUN)}`,
  citationText: `Maritime Treaties Atlas (2026), https://maritimetreaties.org, data as at ${rawData.asOfIMO} (IMO) and ${rawData.asOfUN} (UN).`,
};

export function toSlug(str) {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const LEGACY_STATE_SLUGS = {
  't-rkiye': 'turkiye',
};

const treatyNamesByIndex = new Map(treatyNames.map((t) => [t.i, t]));
if (
  rawData.conventions.length !== 64 ||
  treatyNames.length !== 64 ||
  treatyNamesByIndex.size !== 64
) {
  throw new Error(
    `Treaty join mismatch: maritimeData has ${rawData.conventions.length} conventions, treatyNames has ${treatyNames.length} (${treatyNamesByIndex.size} unique indices). Expected 64 ↔ 64.`
  );
}

export const PARTY_ELIGIBLE_COUNT = rawData.entities.filter((e) => e.t !== 'A').length;

export const CONVENTIONS = rawData.conventions.map((c) => {
  const tn = treatyNamesByIndex.get(c.i);
  if (!tn) {
    throw new Error(`Missing treatyNames.json entry for convention index ${c.i}`);
  }
  let ratified = 0;
  let denounced = 0;
  for (const e of rawData.entities) {
    if (e.t === 'A') continue;
    const ch = e.s[c.i];
    if (ch === 'x') ratified++;
    else if (ch === 'd') denounced++;
  }
  return {
    ...c,
    rawName: c.n,
    n: tn.short,
    short: tn.short,
    title: tn.title,
    slug: tn.slug,
    legacySlug: tn.legacySlug,
    ratified,
    denounced,
    notParty: PARTY_ELIGIBLE_COUNT - ratified - denounced,
    pct: (ratified / PARTY_ELIGIBLE_COUNT) * 100,
  };
});

export const QUICK_MAP_CONVENTIONS = [0, 3, 2, 6, 32, 61, 37, 63].map((idx) => ({
  idx,
  label: CONVENTIONS[idx].short,
}));

export function findConventionBySlug(slug) {
  if (!slug) return undefined;
  const s = slug.toLowerCase();
  return CONVENTIONS.find((c) => c.slug === s || c.legacySlug === s);
}

export function findEntityByQuery(name) {
  if (!name) return undefined;
  const s = name.toLowerCase();
  const mapped = LEGACY_STATE_SLUGS[s] || s;
  const folded = toSlug(name);
  return ENTITIES.find(
    (e) => e.name.toLowerCase() === s || e.slug === mapped || e.slug === folded
  );
}

export const TOTAL_CONVS = CONVENTIONS.length;

export const ENTITIES = rawData.entities.map((e, idx) => {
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
    typeLabel: TYPE_LABELS[e.t],
    s: e.s,
    ratified,
    unRat,
    imoRat,
    denounced,
    notParty: TOTAL_CONVS - ratified - denounced,
    pct: (ratified / TOTAL_CONVS) * 100,
  };
});

const sortedForRank = [...ENTITIES].sort(
  (a, b) => b.ratified - a.ratified || a.name.localeCompare(b.name)
);
sortedForRank.forEach((e, i) => {
  e.rank =
    i > 0 && sortedForRank[i - 1].ratified === e.ratified
      ? sortedForRank[i - 1].rank
      : i + 1;
});

export const TOTAL_RATIFICATIONS = ENTITIES.reduce((s, e) => s + e.ratified, 0);
export const TOTAL_DENUNCIATIONS = ENTITIES.reduce((s, e) => s + e.denounced, 0);

export function getEntityDomainStats(ent, cat) {
  const items = cat === 'ALL' ? CONVENTIONS : CONVENTIONS.filter((c) => c.c === cat);
  let rat = 0;
  let den = 0;
  for (const c of items) {
    if (ent.s[c.i] === 'x') rat++;
    else if (ent.s[c.i] === 'd') den++;
  }
  return {
    rat,
    den,
    total: items.length,
    pct: items.length ? (rat / items.length) * 100 : 0,
  };
}

export function downloadCSV(filename, rows) {
  const csv = rows
    .map((r) =>
      r
        .map((cell) => {
          const s = String(cell ?? '');
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(',')
    )
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function inferYearFromName(name) {
  const m4 = name.match(/\b(19\d{2}|20\d{2})\b/);
  if (m4) return m4[1];
  const m2 = name.match(/\b(\d{2})(?:\s|$|\))/);
  if (m2) {
    const yy = Number(m2[1]);
    return yy >= 40 ? `19${m2[1]}` : `20${m2[1]}`;
  }
  return null;
}

export function getTreatyMetadata(conv) {
  const custom = TREATY_METADATA_OVERRIDES[conv.i];
  const year = inferYearFromName(conv.n);
  const asOf = conv.o === 'UN' ? META.asOfUN : META.asOfIMO;
  if (custom) {
    return {
      ...custom,
      year: year || custom.adopted.slice(-4),
      asOf,
    };
  }
  return {
    citation: `${conv.o} · ${conv.c.toUpperCase()}`,
    adopted: year ? `ADOPTED ${year}` : null,
    inForce: null,
    year: year || '—',
    asOf,
    summary: `International maritime instrument administered by the ${
      conv.o === 'UN'
        ? 'United Nations Division for Ocean Affairs and the Law of the Sea (UN DOALOS)'
        : 'International Maritime Organization (IMO)'
    } within the ${conv.c} legal domain. Ratification and denunciation status reflects official depository records as of ${asOf}.`,
    provisions: [
      `Categorized under ${conv.c} across ${ENTITIES.length} tracked states, associate members, and regional integration organizations.`,
      `Currently records ${conv.ratified} active contracting ${conv.ratified === 1 ? 'party' : 'parties'} (${conv.pct.toFixed(1)}% global coverage)${
        conv.denounced > 0 ? ` and ${conv.denounced} formal ${conv.denounced === 1 ? 'denunciation' : 'denunciations'}` : ''
      }.`,
    ],
    sourceLabel: conv.o === 'UN' ? 'UN Treaty Collection · Ch. XXI' : 'IMO Status of Treaties (x-Status.xlsx)',
    sourceUrl:
      conv.o === 'UN'
        ? 'https://treaties.un.org/Pages/Treaties.aspx?id=21&subid=A&clang=_en'
        : 'https://www.imo.org/en/About/Conventions/Pages/StatusOfConventions.aspx',
  };
}

