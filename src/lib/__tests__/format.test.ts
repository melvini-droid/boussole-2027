import { describe, expect, it } from 'vitest';
import { num, pct } from '../format';

describe('format', () => {
  it('écrit les nombres à la française', () => {
    expect(num(32.94)).toBe('32,9');
    expect(num(-1.26)).toBe('−1,3');
    expect(num(7, 0)).toBe('7');
  });
  it('met une espace insécable avant %', () => {
    expect(pct(32.9)).toBe('32,9\u202f%');
    expect(pct(12.4, 0)).toBe('12\u202f%');
  });
});
