import { describe, expect, it } from 'vitest';
import { ISSUE_SUMMARY } from '../issueDetails';
import { ISSUES } from '../../data/issues';
import type { IssueDetail } from '../../types';

const details = import.meta.glob<IssueDetail>('../../data/issue-details/*.json', { eager: true, import: 'default' });

describe("index des dossiers d'idées (généré à la compilation)", () => {
  it('reprend fidèlement outil, difficulté et verdicts corrigés de chaque dossier', () => {
    const files = Object.values(details);
    expect(files.length).toBeGreaterThan(0);
    for (const d of files) {
      expect(ISSUE_SUMMARY[d.key]).toEqual({
        vehicle: d.implementation.vehicle,
        difficulty: d.implementation.difficulty,
        outcomes: d.precedents.map((p) => p.outcome ?? null),
      });
    }
  });

  it('chaque idée de issues.ts a son dossier', () => {
    for (const is of ISSUES) expect(ISSUE_SUMMARY[is.key], is.key).toBeDefined();
  });
});
