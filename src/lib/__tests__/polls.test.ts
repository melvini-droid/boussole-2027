import { describe, expect, it } from 'vitest';
import { DAY_MS, smoothTrend, valueAt } from '../data';
import { computePollStats, latestShareById } from '../polls';
import { POLLS } from '../pollsData';

describe('smoothTrend', () => {
  it('rend une valeur constante pour des sondages constants', () => {
    const pts = Array.from({ length: 10 }, (_, i) => ({ t: i * 7 * DAY_MS, v: 20 }));
    const tr = smoothTrend(pts);
    expect(tr.length).toBeGreaterThan(0);
    for (const p of tr) expect(p.v).toBeCloseTo(20, 6);
  });

  it('ne dépasse pas le premier et le dernier sondage', () => {
    const pts = [
      { t: 0, v: 10 },
      { t: 30 * DAY_MS, v: 20 },
    ];
    const tr = smoothTrend(pts);
    expect(tr[0].t).toBe(0);
    expect(tr[tr.length - 1].t).toBe(30 * DAY_MS);
  });

  it('valueAt interpole et renvoie undefined hors de la période', () => {
    const tr = [
      { t: 0, v: 10 },
      { t: 10, v: 20 },
    ];
    expect(valueAt(tr, 5)).toBe(15);
    expect(valueAt(tr, -1)).toBeUndefined();
    expect(valueAt(tr, 11)).toBeUndefined();
  });
});

describe('computePollStats (données réelles)', () => {
  const stats = computePollStats();

  it('produit des moyennes plausibles, triées de la plus haute à la plus basse', () => {
    expect(stats.length).toBeGreaterThan(3);
    for (const s of stats) {
      expect(s.latest).toBeGreaterThanOrEqual(0);
      expect(s.latest).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < stats.length; i++) expect(stats[i - 1].latest).toBeGreaterThanOrEqual(stats[i].latest);
  });

  it('les tailles de pastilles de la boussole viennent de candidats connus', () => {
    const shares = latestShareById();
    expect(Object.keys(shares).length).toBeGreaterThan(3);
  });

  it("le bundle ne garde que les champs affichés (allègement à la compilation)", () => {
    expect(Object.keys(POLLS.firstRound[0]).sort()).toEqual(['fieldEnd', 'institute', 'results']);
  });
});

describe('regroupement des instituts', () => {
  it('ramène chaque libellé à son institut', async () => {
    const { instituteName, institutes } = await import('../polls');
    expect(instituteName('Ifop pour LCI, Le Figaro et Sud Radio')).toBe('Ifop');
    expect(instituteName('Cluster17 pour Le Point')).toBe('Cluster 17');
    expect(instituteName('Cluster 17 pour Politico')).toBe('Cluster 17');
    const names = institutes().map((i) => i.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names.every((n) => !n.includes(' pour '))).toBe(true);
  });
});
