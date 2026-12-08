import rawData from '../data/maritimeData.json';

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

export const QUICK_MAP_CONVENTIONS = [
  { idx: 0, label: 'UNCLOS 1982' },
  { idx: 3, label: 'BBNJ High Seas 2023' },
  { idx: 2, label: 'UN Fish Stocks 1995' },
  { idx: 6, label: 'SOLAS 74' },
  { idx: 32, label: 'MARPOL Annex VI' },
  { idx: 61, label: 'Ballast Water 2004' },
  { idx: 37, label: 'CLC 69 (80 Den.)' },
  { idx: 63, label: 'Hong Kong Conv.' },
];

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
};

export function toSlug(str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const CONVENTIONS = rawData.conventions.map((c) => {
  let ratified = 0;
  let denounced = 0;
  for (const e of rawData.entities) {
    const ch = e.s[c.i];
    if (ch === 'x') ratified++;
    else if (ch === 'd') denounced++;
  }
  return {
    ...c,
    slug: toSlug(c.n),
    ratified,
    denounced,
    notParty: rawData.entities.length - ratified - denounced,
    pct: (ratified / rawData.entities.length) * 100,
  };
});

export function findConventionBySlug(slug) {
  if (!slug) return undefined;
  const s = slug.toLowerCase();
  return CONVENTIONS.find((c) => c.slug === s || c.slug.startsWith(s));
}

export function findEntityByQuery(name) {
  if (!name) return undefined;
  const s = name.toLowerCase();
  return ENTITIES.find((e) => e.name.toLowerCase() === s || toSlug(e.name) === s);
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
