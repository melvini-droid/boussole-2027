import { describe, expect, it } from 'vitest';
import { clockLabels, electionClock } from '../electionClock';

const t = (iso: string) => new Date(iso).getTime();

describe('electionClock', () => {
  it('compte les jours avant le premier tour', () => {
    expect(electionClock(t('2026-12-21T10:00:00+01:00'), '2027-04-18', '2027-05-02')).toEqual({ kind: 'before', round: 1, days: 118 });
  });
  it('affiche le jour du vote jusqu’à 20 h', () => {
    expect(electionClock(t('2027-04-18T19:59:00+02:00'), '2027-04-18', '2027-05-02')).toEqual({ kind: 'today', round: 1 });
  });
  it('passe au second tour après la fermeture des bureaux', () => {
    expect(electionClock(t('2027-04-18T20:01:00+02:00'), '2027-04-18', '2027-05-02')).toEqual({ kind: 'before', round: 2, days: 14 });
  });
  it('termine après le second tour', () => {
    const s = electionClock(t('2027-05-02T21:00:00+02:00'), '2027-04-18', '2027-05-02');
    expect(s).toEqual({ kind: 'after' });
    expect(clockLabels(s).short).toBe('Résultats');
  });
  it('accorde « jour » au singulier', () => {
    expect(clockLabels({ kind: 'before', round: 2, days: 1 }).aria).toBe('Second tour dans 1 jour');
  });
});
