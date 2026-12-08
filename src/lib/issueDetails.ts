import type { IssueDetail } from '../types';

// Un fichier JSON par idée dans src/data/issue-details/<clé>.json (chargés à la compilation).
const files = import.meta.glob('../data/issue-details/*.json', { eager: true, import: 'default' }) as Record<string, IssueDetail>;

export const ISSUE_DETAILS: Record<string, IssueDetail> = Object.fromEntries(
  Object.values(files)
    .filter((d) => d && typeof d === 'object' && d.key)
    .map((d) => [d.key, d]),
);
