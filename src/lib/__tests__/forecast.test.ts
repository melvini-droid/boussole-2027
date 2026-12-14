import { describe, expect, it } from 'vitest';
import { defaultTransfer, qualifyChances, runoff, sigmaFor } from '../forecast';

describe('chances d’accéder au second tour', () => {
  const field = [
    { id: 'a', mean: 31, bloc: 3 },
    { id: 'b', mean: 17, bloc: -8 },
    { id: 'c', mean: 14, bloc: 6 },
    { id: 'd', mean: 3, bloc: 0 },
  ];
  it('donne des probabilités qui somment à 2 (deux qualifiés par tirage)', () => {
    const p = qualifyChances(field, 120, 5000);
    expect(Object.values(p).reduce((s, v) => s + v, 0)).toBeCloseTo(2, 5);
  });
  it('classe les candidats dans l’ordre des sondages et reste stable d’un calcul à l’autre', () => {
    const p = qualifyChances(field, 120, 5000);
    expect(p.a).toBeGreaterThan(p.b);
    expect(p.b).toBeGreaterThan(p.c);
    expect(p.c).toBeGreaterThan(p.d);
    expect(p.a).toBeGreaterThan(0.9);
    expect(p.d).toBeLessThan(0.05);
    expect(qualifyChances(field, 120, 5000)).toEqual(p);
  });
  it('grandit l’incertitude avec le score et la distance au vote', () => {
    expect(sigmaFor(30, 120)).toBeGreaterThan(sigmaFor(10, 120));
    expect(sigmaFor(20, 200)).toBeGreaterThan(sigmaFor(20, 10));
  });
});

describe('simulateur de second tour', () => {
  it('reporte les voix vers le finaliste le plus proche', () => {
    expect(defaultTransfer({ eco: 5, soc: 5 }, { eco: 6, soc: 6 }, { eco: -6, soc: -6 })).toBeGreaterThan(0.9);
    expect(defaultTransfer({ eco: 0, soc: 0 }, { eco: 5, soc: 0 }, { eco: -5, soc: 0 })).toBeCloseTo(0.5, 5);
  });
  it('calcule le résultat en % des exprimés', () => {
    const r = runoff({ aShare: 30, bShare: 20, others: [{ share: 50, toA: 0.2 }], abstention: 0.5 });
    // A : 30 + 25 × 0,2 = 35 ; B : 20 + 25 × 0,8 = 40
    expect(r.a).toBeCloseTo((35 / 75) * 100, 5);
    expect(r.b).toBeCloseTo((40 / 75) * 100, 5);
  });
});
