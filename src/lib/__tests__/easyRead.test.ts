import { describe, expect, it } from 'vitest';
import { EASY_CANDIDATES, EASY_ISSUES } from '../../data/easyRead';
import { ISSUES } from '../../data/issues';
import { CANDIDATES } from '../data';

describe('lecture facile', () => {
  it('a une version simplifiée pour chaque idée', () => {
    expect(ISSUES.filter((i) => !EASY_ISSUES[i.key]).map((i) => i.key)).toEqual([]);
  });
  it('a une version simplifiée pour chaque candidat déclaré', () => {
    expect(CANDIDATES.filter((c) => !EASY_CANDIDATES[c.id]).map((c) => c.id)).toEqual([]);
  });
  it('reste en phrases courtes (30 mots au plus en moyenne)', () => {
    for (const t of [...Object.values(EASY_ISSUES), ...Object.values(EASY_CANDIDATES)]) {
      const sentences = t.split(/[.!?](\s|$)/).filter((s) => s.trim().length > 3);
      const words = t.split(/\s+/).length;
      expect(words / sentences.length).toBeLessThan(30);
    }
  });
});
