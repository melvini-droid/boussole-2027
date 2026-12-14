/**
 * Dates utiles pour voter, calculées à partir de la date du 1er tour (règles du répertoire électoral unique) :
 * inscription en ligne jusqu'au 6ᵉ mercredi avant le scrutin, en mairie ou par courrier jusqu'au 6ᵉ vendredi.
 */
const DAY = 86400000;
const parse = (iso: string) => new Date(iso + 'T12:00:00Z');
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** n-ième jour de la semaine `weekday` (0 = dimanche … 6 = samedi) strictement avant `date`. */
export function nthWeekdayBefore(dateIso: string, weekday: number, n: number): string {
  let d = parse(dateIso).getTime() - DAY;
  let found = 0;
  for (;;) {
    if (new Date(d).getUTCDay() === weekday && ++found === n) return iso(new Date(d));
    d -= DAY;
  }
}

export interface VoteDate {
  date: string;
  title: string;
  detail: string;
}

export function voteDates(firstRound: string, secondRound?: string): VoteDate[] {
  const list: VoteDate[] = [
    {
      date: nthWeekdayBefore(firstRound, 3, 6),
      title: 'Dernier jour pour s’inscrire en ligne',
      detail: 'Inscription sur les listes électorales sur service-public.fr (6ᵉ mercredi avant le 1er tour).',
    },
    {
      date: nthWeekdayBefore(firstRound, 5, 6),
      title: 'Dernier jour pour s’inscrire en mairie ou par courrier',
      detail: 'Au-delà, il n’est plus possible de s’inscrire pour cette élection, sauf cas particuliers (6ᵉ vendredi avant le 1er tour).',
    },
    { date: firstRound, title: '1er tour de l’élection présidentielle', detail: 'Bureaux de vote ouverts en général de 8 h à 19 h (jusqu’à 20 h dans certaines grandes villes).' },
  ];
  if (secondRound) list.push({ date: secondRound, title: '2nd tour de l’élection présidentielle', detail: 'Entre les deux candidats arrivés en tête au 1er tour.' });
  return list;
}

/** Fichier agenda (.ics) avec ces dates, en événements « journée entière ». */
export function toIcs(dates: VoteDate[]): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/[,;]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
  const next = (d: string) => iso(new Date(parse(d).getTime() + DAY)).replace(/-/g, '');
  const events = dates.map(
    (d, i) =>
      [
        'BEGIN:VEVENT',
        `UID:boussole-2027-${d.date}-${i}@boussole-2027`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${d.date.replace(/-/g, '')}`,
        `DTEND;VALUE=DATE:${next(d.date)}`,
        `SUMMARY:${esc(d.title)}`,
        `DESCRIPTION:${esc(d.detail)}`,
        'BEGIN:VALARM',
        'TRIGGER:-P2D',
        'ACTION:DISPLAY',
        `DESCRIPTION:${esc(d.title)}`,
        'END:VALARM',
        'END:VEVENT',
      ].join('\r\n'),
  );
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Boussole 2027//FR', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR', ''].join('\r\n');
}
