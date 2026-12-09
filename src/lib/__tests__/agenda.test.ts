import { describe, expect, it } from 'vitest';
import { parseFuzzyDate, recentEvents, upcomingAgenda } from '../agenda';

describe('parseFuzzyDate', () => {
  it('jour précis', () => {
    expect(parseFuzzyDate('2027-03-12')?.label).toBe('12 mars 2027');
    expect(parseFuzzyDate('2027-03-12T18:00')?.label).toBe('12 mars 2027');
  });
  it('plage de jours', () => {
    const d = parseFuzzyDate('2026-12-10/13')!;
    expect(d.label).toBe('10-13 déc. 2026');
    expect(d.end - d.start).toBeGreaterThan(3 * 86400000);
  });
  it('mois entier', () => {
    expect(parseFuzzyDate('2027-01')?.label).toBe('janv. 2027');
  });
  it('rejette une date illisible', () => {
    expect(parseFuzzyDate('bientôt')).toBeNull();
    expect(parseFuzzyDate('2027-13-01')).toBeNull();
  });
});

describe('upcomingAgenda', () => {
  const ctx = {
    firstRound: '2027-04-18',
    secondRound: '2027-05-02',
    sponsorshipDeadline: '2027-03-12T18:00',
    upcoming: [
      { date: '2027-03-12', event: 'Clôture des parrainages (18h).' },
      { date: '2026-12-10/13', event: 'Vote des adhérents.' },
      { date: '2026-11-01', event: 'Passé.' },
    ],
  };
  const now = Date.UTC(2026, 11, 11); // 11 décembre 2026

  it('garde ce qui est à venir ou en cours, trié, avec les dates du scrutin', () => {
    const list = upcomingAgenda(ctx, now);
    expect(list.map((x) => x.label)).toEqual(['10-13 déc. 2026', '12 mars 2027', '18 avr. 2027', '2 mai 2027']);
  });

  it('ne double pas une échéance officielle déjà présente, mais la met en avant', () => {
    const list = upcomingAgenda(ctx, now);
    const parrainages = list.filter((x) => x.label === '12 mars 2027');
    expect(parrainages).toHaveLength(1);
    expect(parrainages[0].key).toBe(true);
  });

  it('derniers faits marquants, du plus récent au plus ancien', () => {
    const events = [
      { date: '2026-02-02', text: 'a' },
      { date: '2026-10-01', text: 'b' },
      { date: '2027-01-01', text: 'futur' },
    ];
    expect(recentEvents({ events }, 3, now).map((e) => e.text)).toEqual(['b', 'a']);
  });
});
