import rawData from '../data/maritimeData.json';
import treatyNames from '../data/treatyNames.json';
import { formatShortDate } from './seoMeta';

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

const TREATY_METADATA_OVERRIDES = {
  0: {
    citation: 'CH. XXI-6',
    adopted: '10 DEC 1982',
    inForce: '16 NOV 1994',
    summary:
      'The United Nations Convention on the Law of the Sea (UNCLOS) establishes the comprehensive legal order governing all ocean space, maritime zones (territorial sea, contiguous zone, EEZ, continental shelf), freedom of navigation, marine environmental protection, and deep seabed resources.',
    provisions: [
      'Defines 12-nautical-mile territorial seas, 200-nm Exclusive Economic Zones (EEZs), and continental shelf limits.',
      'Establishes the International Tribunal for the Law of the Sea (ITLOS), the International Seabed Authority (ISA), and the Commission on the Limits of the Continental Shelf.',
      'Sets binding obligations on flag, coastal, and port states to protect and preserve the marine environment (Part XII).',
    ],
    sourceLabel: 'UN Treaty Collection · Ch. XXI-6',
    sourceUrl: 'https://treaties.un.org/Pages/ViewDetailsIII.aspx?src=TREATY&mtdsg_no=XXI-6&chapter=21',
  },
  1: {
    citation: 'CH. XXI-6a',
    adopted: '28 JUL 1994',
    inForce: '28 JUL 1996',
    summary:
      'The 1994 Agreement relating to the implementation of Part XI of UNCLOS modifies the deep seabed mining regime in the Area to facilitate universal participation by industrialized and developing states alike.',
    provisions: [
      'Interprets and applies jointly with Part XI of UNCLOS as a single instrument.',
      'Reforms decision-making in the Council of the International Seabed Authority and market-oriented seabed production policies.',
    ],
    sourceLabel: 'UN Treaty Collection · Ch. XXI-6a',
    sourceUrl: 'https://treaties.un.org/Pages/ViewDetails.aspx?src=TREATY&mtdsg_no=XXI-6-a&chapter=21',
  },
  2: {
    citation: 'CH. XXI-7',
    adopted: '04 AUG 1995',
    inForce: '11 DEC 2001',
    summary:
      'The UN Fish Stocks Agreement implements UNCLOS provisions for the long-term conservation and sustainable use of straddling fish stocks and highly migratory fish stocks on the high seas and within adjacent EEZs.',
    provisions: [
      'Mandates the precautionary approach and ecosystem-based management for high-seas fisheries.',
      'Strengthens the role of Regional Fisheries Management Organizations (RFMOs) and high-seas boarding and inspection compliance.',
    ],
    sourceLabel: 'UN Treaty Collection · Ch. XXI-7',
    sourceUrl: 'https://treaties.un.org/Pages/ViewDetails.aspx?src=TREATY&mtdsg_no=XXI-7&chapter=21',
  },
  3: {
    citation: 'CH. XXI-10',
    adopted: '19 JUN 2023',
    inForce: '17 JAN 2026',
    summary:
      'The Agreement under UNCLOS on the Conservation and Sustainable Use of Marine Biological Diversity of Areas beyond National Jurisdiction (BBNJ / High Seas Treaty) creates a binding global framework for high-seas biodiversity governance.',
    provisions: [
      'Establishes mechanisms for Area-Based Management Tools (ABMTs), including high-seas Marine Protected Areas (MPAs).',
      'Mandates Environmental Impact Assessments (EIAs) for planned activities in areas beyond national jurisdiction.',
      'Creates a fair and equitable benefit-sharing regime for Marine Genetic Resources (MGRs) and capacity-building.',
    ],
    sourceLabel: 'UN Treaty Collection · Ch. XXI-10',
    sourceUrl: 'https://treaties.un.org/Pages/ViewDetails.aspx?src=TREATY&mtdsg_no=XXI-10&chapter=21',
  },
  4: {
    citation: 'IMO · CONSTITUTIVE',
    adopted: '06 MAR 1948',
    inForce: '17 MAR 1958',
    summary:
      'The Convention on the International Maritime Organization establishes the specialized UN agency responsible for global maritime safety, security, and the prevention of marine and atmospheric pollution from ships.',
    provisions: [
      'Defines IMO membership, Assembly, Council, and technical committees (MSC, MEPC, LEG, FAL, TCC).',
    ],
    sourceLabel: 'IMO Status of Treaties',
    sourceUrl: 'https://www.imo.org/en/About/Conventions/Pages/StatusOfConventions.aspx',
  },
  6: {
    citation: 'IMO · SAFETY',
    adopted: '01 NOV 1974',
    inForce: '25 MAY 1980',
    summary:
      'The International Convention for the Safety of Life at Sea (SOLAS 1974) is the foundational international treaty setting minimum construction, equipment, and operational safety standards for merchant ships.',
    provisions: [
      'Covers ship construction, fire protection, life-saving appliances, radiocommunications (GMDSS), safety of navigation, ISM Code, and ISPS maritime security.',
      'Uses the tacit acceptance procedure to keep technical chapters continuously updated.',
    ],
    sourceLabel: 'IMO · SOLAS 1974',
    sourceUrl: 'https://www.imo.org/en/About/Conventions/Pages/International-Convention-for-the-Safety-of-Life-at-Sea-(SOLAS),-1974.aspx',
  },
  28: {
    citation: 'IMO · ENVIRONMENT',
    adopted: '02 NOV 1973',
    inForce: '02 OCT 1983',
    summary:
      'MARPOL 73/78 Annexes I & II establish mandatory global regulations preventing operational and accidental pollution of the marine environment by oil and noxious liquid substances carried in bulk.',
    provisions: [
      'Requires double hulls, oil record books, oily-water separators, and discharge controls in Special Areas.',
    ],
    sourceLabel: 'IMO · MARPOL 73/78',
    sourceUrl: 'https://www.imo.org/en/About/Conventions/Pages/International-Convention-for-the-Prevention-of-Pollution-from-Ships-(MARPOL).aspx',
  },
  32: {
    citation: 'IMO · ENVIRONMENT',
    adopted: '26 SEP 1997',
    inForce: '19 MAY 2005',
    summary:
      'MARPOL Annex VI regulates air pollution from ships, including sulphur oxide (SOx) and nitrogen oxide (NOx) emissions, Emission Control Areas (ECAs), and mandatory GHG energy-efficiency measures (EEDI, EEXI, CII).',
    provisions: [
      'Enforces the global 0.50% fuel oil sulphur cap and stricter 0.10% limits inside Emission Control Areas.',
      'Provides the regulatory vehicle for IMO ship carbon intensity and decarbonization measures.',
    ],
    sourceLabel: 'IMO · MARPOL Annex VI',
    sourceUrl: 'https://www.imo.org/en/About/Conventions/Pages/International-Convention-for-the-Prevention-of-Pollution-from-Ships-(MARPOL).aspx',
  },
  37: {
    citation: 'IMO · LIABILITY',
    adopted: '29 NOV 1969',
    inForce: '19 JUN 1975',
    summary:
      'The 1969 Civil Liability Convention established strict shipowner liability and compulsory insurance for oil pollution damage. Most maritime states have formally denounced CLC 1969 in favor of the higher limits under the 1992 Protocol.',
    provisions: [
      'Requires states ratifying the 1992 CLC Protocol to denounce the original 1969 instrument to avoid dual-regime conflict.',
    ],
    sourceLabel: 'IMO · CLC 1969',
    sourceUrl: 'https://www.imo.org/en/About/Conventions/Pages/International-Convention-on-Civil-Liability-for-Oil-Pollution-Damage-(CLC).aspx',
  },
  61: {
    citation: 'IMO · ENVIRONMENT',
    adopted: '13 FEB 2004',
    inForce: '08 SEP 2017',
    summary:
      'The International Convention for the Control and Management of Ships’ Ballast Water and Sediments prevents the spread of invasive aquatic species across marine ecosystems through mandatory ballast water management standards.',
    provisions: [
      'Requires ships to maintain a Ballast Water Management Plan, Ballast Water Record Book, and meet D-2 biological treatment standards.',
    ],
    sourceLabel: 'IMO · Ballast Water 2004',
    sourceUrl: 'https://www.imo.org/en/About/Conventions/Pages/International-Convention-for-the-Control-and-Management-of-Ships%27-Ballast-Water-and-Sediments-(BWM).aspx',
  },
  63: {
    citation: 'IMO · ENVIRONMENT',
    adopted: '15 MAY 2009',
    inForce: '26 JUN 2025',
    summary:
      'The Hong Kong International Convention for the Safe and Environmentally Sound Recycling of Ships ensures that vessels recycled at the end of their operational lives do not pose unnecessary risks to human health, safety, or the environment.',
    provisions: [
      'Mandates an Inventory of Hazardous Materials (IHM) throughout a ship’s operational life and authorized Ship Recycling Facilities.',
    ],
    sourceLabel: 'IMO · Hong Kong Convention',
    sourceUrl: 'https://www.imo.org/en/About/Conventions/Pages/The-Hong-Kong-International-Convention-for-the-Safe-and-Environmentally-Sound-Recycling-of-Ships.aspx',
  },
};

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

