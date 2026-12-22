import { describe, expect, it } from 'vitest';
import { BUDGET_MEASURES } from '../../data/budgetMeasures';
import { simulate } from '../../components/BudgetSimulator';
import { ISSUES } from '../../data/issues';

describe('simulateur de budget', () => {
  it('chaque mesure renvoie à une idée existante, avec une fourchette ordonnée', () => {
    const keys = new Set(ISSUES.map((i) => i.key));
    for (const m of BUDGET_MEASURES) {
      expect(keys.has(m.issue)).toBe(true);
      expect(m.low).toBeLessThanOrEqual(m.high);
    }
  });
  it('additionne les fourchettes', () => {
    const r = simulate(['abroger-2023', 'isf']);
    expect(r.lo).toBe(7);
    expect(r.hi).toBe(13);
    expect(r.deficitLo).toBeCloseTo(152.5 + 7);
  });
});
