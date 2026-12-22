import { describe, expect, it } from 'vitest';
import { campaignDates, nthWeekdayBefore, procurationReminders, toIcs, voteDates } from '../voteDates';

describe('dates pour voter', () => {
  it('retrouve les dates limites d’inscription de 2022 (scrutin du 10 avril 2022)', () => {
    expect(nthWeekdayBefore('2022-04-10', 3, 6)).toBe('2022-03-02'); // en ligne
    expect(nthWeekdayBefore('2022-04-10', 5, 6)).toBe('2022-03-04'); // mairie
  });
  it('calcule les dates de 2027', () => {
    const d = voteDates('2027-04-18', '2027-05-02');
    expect(d.map((x) => x.date)).toEqual(['2027-03-10', '2027-03-12', '2027-04-18', '2027-05-02']);
  });
  it('produit un fichier agenda valide', () => {
    const ics = toIcs(voteDates('2027-04-18'));
    expect(ics.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(ics).toContain('DTSTART;VALUE=DATE:20270418');
    expect(ics).toContain('DTEND;VALUE=DATE:20270419');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
  });
  it('ajoute les rappels de procuration et les échéances de campagne', () => {
    expect(procurationReminders('2027-04-18', '2027-05-02').map((d) => d.date)).toEqual(['2027-04-08', '2027-04-22']);
    const c = campaignDates([
      { date: '2027-03-12/14', event: 'Débat' },
      { date: '2027-01', event: 'Trop vague' },
    ]);
    expect(c).toHaveLength(1);
    const ics = toIcs(c);
    expect(ics).toContain('DTEND;VALUE=DATE:20270315');
    expect(ics).toContain('TRIGGER:-P1D');
    expect(ics).toContain('REFRESH-INTERVAL');
  });
});
