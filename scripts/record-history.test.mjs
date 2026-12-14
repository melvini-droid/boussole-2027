import { describe, expect, it } from 'vitest';
import { bucket, diff, snapshot } from './record-history.mjs';

const data = (o = {}) => ({
  candidates: [{ id: 'x', name: 'X', status: 'déclaré', eco: 2, soc: -1, issues: { a: 1, b: -2 }, ...o }],
});

describe('journal des changements de position', () => {
  it('classe les positions comme l’application', () => {
    expect([bucket(2), bucket(0.5), bucket(0.2), bucket(-0.6), bucket(-1.5), bucket(undefined)]).toEqual([2, 1, 0, -1, -2, null]);
  });
  it('ne note rien quand rien ne change vraiment', () => {
    const before = snapshot(data());
    const after = data({ issues: { a: 1.2, b: -1.8 }, drift: { eco: 0.1, soc: 0 } });
    expect(diff(before, snapshot(after), after, '2026-12-14')).toEqual([]);
  });
  it('note un déplacement sur un axe et un changement de catégorie sur un sujet', () => {
    const before = snapshot(data());
    const after = data({ issues: { a: 1.6, b: -2 }, drift: { eco: 0.4, soc: 0, note: 'raison', updatedAt: '2026-12-14' } });
    const changes = diff(before, snapshot(after), after, '2026-12-14');
    expect(changes).toEqual([
      { date: '2026-12-14', id: 'x', kind: 'eco', from: 2, to: 2.4, note: 'raison' },
      { date: '2026-12-14', id: 'x', kind: 'issue', key: 'a', from: 1, to: 1.6 },
    ]);
  });
  it('ignore les nouveaux candidats et les candidats non déclarés', () => {
    const after = { candidates: [...data().candidates, { id: 'y', name: 'Y', status: 'incertain', eco: 0, soc: 0, issues: {} }] };
    expect(Object.keys(snapshot(after))).toEqual(['x']);
    expect(diff({}, snapshot(after), after, '2026-12-14')).toEqual([]);
  });
});
