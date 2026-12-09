import { useEffect, useState } from 'react';
import summary from 'virtual:issue-summary';
import type { IssueDetail, IssueSummary } from '../types';

/** L'essentiel de chaque dossier (outil, difficulté, verdicts), connu sans rien charger. */
export const ISSUE_SUMMARY: Record<string, IssueSummary> = summary;

// Un fichier JSON par idée dans src/data/issue-details/<clé>.json, chargé seulement à l'ouverture du dossier.
const files = import.meta.glob<IssueDetail>('../data/issue-details/*.json', { import: 'default' });
const LOADERS: Record<string, () => Promise<IssueDetail>> = Object.fromEntries(
  Object.entries(files).map(([p, load]) => [p.slice(p.lastIndexOf('/') + 1, -'.json'.length), load]),
);

/** Dossier complet d'une idée : `undefined` pendant le chargement, `null` s'il n'existe pas. */
export function useIssueDetail(key: string): IssueDetail | null | undefined {
  const [state, setState] = useState<{ key: string; detail: IssueDetail | null } | null>(null);
  useEffect(() => {
    let alive = true;
    const load = LOADERS[key];
    if (!load) setState({ key, detail: null });
    else
      load()
        .then((d) => alive && setState({ key, detail: d }))
        .catch(() => alive && setState({ key, detail: null }));
    return () => {
      alive = false;
    };
  }, [key]);
  return state?.key === key ? state.detail : undefined;
}
