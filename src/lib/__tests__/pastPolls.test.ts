import { describe, expect, it } from 'vitest';
import { ELECTIONS, meanError } from '../../components/PastPolls';

describe('sondages des présidentielles passées', () => {
  it('contient 2017 et 2022 avec les résultats officiels', () => {
    const y2022 = ELECTIONS.find((e) => e.year === 2022)!;
    expect(y2022.results['Emmanuel Macron']).toBe(27.85);
    expect(ELECTIONS.every((e) => e.snapshots.every((s) => s.polls > 0))).toBe(true);
  });
  it('se rapproche du résultat à l’approche du vote', () => {
    for (const e of ELECTIONS) expect(meanError(e, 7)!).toBeLessThan(meanError(e, 120)!);
  });
});
