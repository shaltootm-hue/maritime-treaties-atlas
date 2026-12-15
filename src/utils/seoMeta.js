export const SITE_ORIGIN = 'https://maritimetreaties.org';
export const SITE_NAME = 'Maritime Treaties Atlas';

export const HOME_TITLE =
  'Maritime Treaties Atlas — International Law of the Sea & IMO Ratification Archive';
export const HOME_DESCRIPTION =
  'Independent, open-access reference archive mapping and comparing 64 international maritime treaties across 201 states and entities.';

const MONTHS = {
  january: '01',
  february: '02',
  march: '03',
  april: '04',
  may: '05',
  june: '06',
  july: '07',
  august: '08',
  september: '09',
  october: '10',
  november: '11',
  december: '12',
};

const SHORT_MONTHS = {
  january: 'Jan',
  february: 'Feb',
  march: 'Mar',
  april: 'Apr',
  may: 'May',
  june: 'Jun',
  july: 'Jul',
  august: 'Aug',
  september: 'Sep',
  october: 'Oct',
  november: 'Nov',
  december: 'Dec',
};

export function parseHumanDateToISO(dateStr) {
  const m = String(dateStr || '').trim().match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (!m) return null;
  const day = m[1].padStart(2, '0');
  const month = MONTHS[m[2].toLowerCase()];
  const year = m[3];
  if (!month) return null;
  return `${year}-${month}-${day}`;
}

export function formatShortDate(dateStr) {
  const m = String(dateStr || '').trim().match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (!m) return String(dateStr || '');
  const shortMonth = SHORT_MONTHS[m[2].toLowerCase()];
  if (!shortMonth) return String(dateStr || '');
  return `${Number(m[1])} ${shortMonth} ${m[3]}`;
}

export function getLatestDataDateISO(asOfIMO, asOfUN) {
  const imoISO = parseHumanDateToISO(asOfIMO);
  const unISO = parseHumanDateToISO(asOfUN);
  if (imoISO && unISO) return imoISO >= unISO ? imoISO : unISO;
  return unISO || imoISO || new Date().toISOString().slice(0, 10);
}

export function getStateTitle(name) {
  return `${name} — maritime treaty status | ${SITE_NAME}`;
}

export function getTreatyTitle(short) {
  return `${short}: parties and status | ${SITE_NAME}`;
}

export const HUB_TITLES = {
  states: `All States and entities — maritime treaty status | ${SITE_NAME}`,
  treaties: `All 64 maritime treaties | ${SITE_NAME}`,
};

export const INFO_TITLES = {
  about: `About | ${SITE_NAME}`,
  methodology: `Methodology | ${SITE_NAME}`,
  legal: `Legal Notice | ${SITE_NAME}`,
};

function pluralize(n, singular, plural) {
  return n === 1 ? singular : plural;
}

export function getStateDescription(ent) {
  const denouncedClause = ent.denounced > 0 ? ` ${ent.denounced} denounced.` : '';
  const sourceClause = ' Source: IMO and UN depositary records.';

  if (ent.type === 'A') {
    return `${ent.ratified} of the 64 maritime treaties tracked apply to ${ent.name} (IMO Associate Member).${denouncedClause}${sourceClause}`;
  }

  const subject = ent.name === 'European Union' ? 'The European Union' : ent.name;
  const isUnclosParty = ent.s[0] === 'x';
  const unclosClause = isUnclosParty ? ', including UNCLOS.' : '; not a party to UNCLOS.';

  return `${subject} is a party to ${ent.ratified} of the 64 maritime treaties tracked: ${ent.imoRat} IMO ${pluralize(ent.imoRat, 'instrument', 'instruments')} and ${ent.unRat} UN Law of the Sea ${pluralize(ent.unRat, 'instrument', 'instruments')}${unclosClause}${denouncedClause}${sourceClause}`;
}

export function getTreatyDescription(conv, asOfIMO, asOfUN) {
  const source =
    conv.o === 'UN'
      ? `UN Treaty Collection, as at ${asOfUN}`
      : `IMO Status of Treaties, as at ${asOfIMO}`;
  const denouncedClause =
    conv.denounced > 0
      ? ` ${conv.denounced} ${pluralize(conv.denounced, 'denunciation', 'denunciations')}.`
      : '';
  const suffix = `. ${conv.ratified} ${pluralize(conv.ratified, 'party', 'parties')} among the 198 States and regional organizations tracked.${denouncedClause} Source: ${source}.`;

  let titlePart = conv.title;
  if (titlePart.length + suffix.length > 300) {
    const maxTitleLen = 300 - suffix.length - 1;
    let trimmed = titlePart.slice(0, maxTitleLen).trimEnd();
    const lastSpace = trimmed.lastIndexOf(' ');
    if (lastSpace > maxTitleLen * 0.7) {
      trimmed = trimmed.slice(0, lastSpace).replace(/[,;:\s]+$/, '');
    }
    titlePart = `${trimmed}…`;
  }
  return `${titlePart}${suffix}`;
}
