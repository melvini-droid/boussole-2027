import { describe, expect, it } from 'vitest';
import { decodeDuo, encodeDuo } from '../duo';

describe('comparaison de quiz entre proches', () => {
  it('encode puis décode le profil résumé', () => {
    const p = { eco: -3.24, soc: 4.5, top: [{ id: 'a', score: 81.4 }, { id: 'b', score: 70 }] };
    const code = encodeDuo(p);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeDuo(code)).toEqual({ eco: -3.2, soc: 4.5, top: [{ id: 'a', score: 81 }, { id: 'b', score: 70 }] });
  });
  it('refuse un code illisible ou hors bornes, et ignore les candidats inconnus', () => {
    expect(decodeDuo('%%%')).toBeNull();
    expect(decodeDuo(encodeDuo({ eco: 50, soc: 0, top: [] }))).toBeNull();
    expect(decodeDuo(encodeDuo({ eco: 1, soc: 1, top: [{ id: 'zz', score: 10 }] }), new Set(['a']))?.top).toEqual([]);
  });
});
