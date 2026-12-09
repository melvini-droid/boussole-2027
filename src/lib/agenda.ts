/**
 * Agenda de la campagne. Les dates des données sont parfois approximatives :
 * « 2027-03-12 », « 2026-12-10/13 » (plusieurs jours), « 2027-01 » (un mois), « 2027-03-12T18:00 ».
 */
export interface AgendaItem {
  /** Début et fin de la période (ms), pour trier et savoir si c'est passé. */
  start: number;
  end: number;
  label: string;
  text: string;
  url?: string;
  /** Échéance électorale officielle (mise en avant). */
  key?: boolean;
}

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const DAY = 86400000;

export function parseFuzzyDate(raw: string): { start: number; end: number; label: string } | null {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2})(?:\/(\d{2}))?)?/.exec(raw.trim());
  if (!m) return null;
  const [, y, mo, d1, d2] = m;
  const year = +y;
  const month = +mo - 1;
  if (month < 0 || month > 11) return null;
  if (!d1) {
    // mois entier
    return { start: Date.UTC(year, month, 1), end: Date.UTC(year, month + 1, 1) - 1, label: `${MONTHS[month]} ${year}` };
  }
  const start = Date.UTC(year, month, +d1);
  const last = d2 ? +d2 : +d1;
  const end = Date.UTC(year, month, last) + DAY - 1;
  const label = d2 ? `${+d1}-${last} ${MONTHS[month]} ${year}` : `${+d1} ${MONTHS[month]} ${year}`;
  return { start, end, label };
}

export interface RaceDates {
  firstRound?: string;
  secondRound?: string;
  sponsorshipDeadline?: string;
  upcoming?: { date: string; event: string; source?: string }[];
  events?: { date: string; text: string; url?: string }[];
}

/** Échéances à venir (y compris celles en cours aujourd'hui), triées, avec les dates officielles du scrutin. */
export function upcomingAgenda(ctx: RaceDates | undefined, now: number = Date.now()): AgendaItem[] {
  if (!ctx) return [];
  const items: AgendaItem[] = [];
  for (const u of ctx.upcoming ?? []) {
    const d = parseFuzzyDate(u.date);
    if (d) items.push({ ...d, text: u.event, url: u.source });
  }
  const official: [string | undefined, string][] = [
    [ctx.sponsorshipDeadline, 'Clôture du dépôt des 500 parrainages.'],
    [ctx.firstRound, "1ᵉʳ tour de l'élection présidentielle."],
    [ctx.secondRound, "2ᵈ tour de l'élection présidentielle."],
  ];
  for (const [date, text] of official) {
    const d = date ? parseFuzzyDate(date) : null;
    if (!d) continue;
    // évite le doublon si l'échéance figure déjà dans les données (même jour)
    const dup = items.find((it) => it.start === d.start);
    if (dup) dup.key = true;
    else items.push({ ...d, text, key: true });
  }
  return items.filter((it) => it.end >= now).sort((a, b) => a.start - b.start);
}

/** Derniers faits marquants, du plus récent au plus ancien. */
export function recentEvents(ctx: RaceDates | undefined, n = 3, now: number = Date.now()): AgendaItem[] {
  return (ctx?.events ?? [])
    .map((e) => {
      const d = parseFuzzyDate(e.date);
      return d ? { ...d, text: e.text, url: e.url } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x && x.start <= now)
    .sort((a, b) => b.start - a.start)
    .slice(0, n);
}
