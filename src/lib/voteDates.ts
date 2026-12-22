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
  /** Dernier jour inclus, pour un événement sur plusieurs jours. */
  end?: string;
  title: string;
  detail: string;
  url?: string;
  /** Rappel avant l'événement, en jours (par défaut 2 ; 0 = pas de rappel). */
  alarmDays?: number;
}

/** Rappels de procuration, dix jours avant chaque tour (le temps qu'elle soit enregistrée). */
export function procurationReminders(firstRound: string, secondRound?: string): VoteDate[] {
  const before = (d: string) => iso(new Date(parse(d).getTime() - 10 * DAY));
  return [firstRound, secondRound]
    .filter((d): d is string => !!d)
    .map((d, i) => ({
      date: before(d),
      title: `Absent au ${i === 0 ? '1er' : '2nd'} tour ? Faites votre procuration`,
      detail: 'Demande en ligne sur maprocuration.gouv.fr, puis validation en commissariat ou en gendarmerie. Mieux vaut ne pas attendre les derniers jours.',
      url: 'https://www.maprocuration.gouv.fr/',
      alarmDays: 0,
    }));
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
export function toIcs(dates: VoteDate[], name = 'Présidentielle 2027'): string {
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
        `DTEND;VALUE=DATE:${next(d.end ?? d.date)}`,
        `SUMMARY:${esc(d.title)}`,
        `DESCRIPTION:${esc(d.detail + (d.url ? '\n' + d.url : ''))}`,
        ...(d.url ? [`URL:${d.url}`] : []),
        ...((d.alarmDays ?? 2) > 0
          ? ['BEGIN:VALARM', `TRIGGER:-P${d.alarmDays ?? 2}D`, 'ACTION:DISPLAY', `DESCRIPTION:${esc(d.title)}`, 'END:VALARM']
          : []),
        'END:VEVENT',
      ].join('\r\n'),
  );
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Boussole 2027//FR',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${esc(name)}`,
    'X-WR-TIMEZONE:Europe/Paris',
    // Agenda par abonnement : les logiciels le relisent chaque jour.
    'REFRESH-INTERVAL;VALUE=DURATION:P1D',
    'X-PUBLISHED-TTL:P1D',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/** Échéances de campagne datées au jour près (débats, dépôt des candidatures…), au format agenda. */
export function campaignDates(upcoming: { date: string; event: string; source?: string }[] = []): VoteDate[] {
  const out: VoteDate[] = [];
  for (const u of upcoming) {
    const m = /^(\d{4}-\d{2}-\d{2})(?:\/(\d{2}))?/.exec(u.date.trim());
    if (!m) continue; // mois seul : trop vague pour un agenda
    out.push({ date: m[1], end: m[2] ? m[1].slice(0, 8) + m[2] : undefined, title: u.event, detail: 'Campagne présidentielle 2027 (Boussole 2027).', url: u.source, alarmDays: 1 });
  }
  return out;
}
