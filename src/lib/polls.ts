import { candidateByName, colorFor, DAY_MS, smoothTrend, toTime, valueAt } from './data';
import { POLLS } from './pollsData';
import type { Series } from '../components/LineChart';

export interface PollStat {
  name: string;
  id?: string;
  color: string;
  latest: number;
  delta30?: number;
  delta90?: number;
  nPolls: number;
  lastPoll: number;
  series: Series;
}

/** Calcule, pour chaque personnalité testée, la moyenne lissée et sa dynamique. */
export function computePollStats(opts: { since?: number; institute?: string } = {}): PollStat[] {
  // Un sondage teste souvent plusieurs hypothèses : on moyenne d'abord chaque personnalité
  // sur les hypothèses d'un même sondage, pour qu'un sondage = un point.
  const groups: Record<string, { t: number; institute: string; vals: Record<string, number[]> }> = {};
  for (const p of POLLS.firstRound) {
    if (opts.institute && instituteName(p.institute) !== opts.institute) continue;
    const t = toTime(p.fieldEnd);
    if (opts.since && t < opts.since) continue;
    const g = (groups[p.institute + '|' + p.fieldEnd] ??= { t, institute: p.institute, vals: {} });
    for (const [name, v] of Object.entries(p.results)) {
      if (typeof v !== 'number' || isNaN(v)) continue;
      (g.vals[name] ??= []).push(v);
    }
  }
  const byName: Record<string, { t: number; v: number; institute: string }[]> = {};
  for (const g of Object.values(groups)) {
    for (const [name, vs] of Object.entries(g.vals)) {
      (byName[name] ??= []).push({ t: g.t, v: vs.reduce((a, b) => a + b, 0) / vs.length, institute: g.institute });
    }
  }
  const lastAll = Math.max(...POLLS.firstRound.map((p) => toTime(p.fieldEnd)));
  return Object.entries(byName)
    .filter(([, pts]) => pts.length >= 2)
    .map(([name, raw]) => {
      const trend = smoothTrend(raw, 21);
      const last = trend[trend.length - 1];
      const at = (days: number) => valueAt(trend, last.t - days * DAY_MS);
      const c = candidateByName(name);
      const d30 = at(30);
      const d90 = at(90);
      return {
        name,
        id: c?.id,
        color: colorFor(name),
        latest: last.v,
        delta30: d30 !== undefined ? last.v - d30 : undefined,
        delta90: d90 !== undefined ? last.v - d90 : undefined,
        nPolls: raw.length,
        lastPoll: Math.max(...raw.map((r) => r.t)),
        series: { key: name, label: name, color: colorFor(name), trend, raw },
      };
    })
    // ne garder que les personnalités encore testées récemment (4 mois avant le dernier sondage)
    .filter((s) => s.lastPoll > lastAll - 120 * DAY_MS)
    .sort((a, b) => b.latest - a.latest);
}

/**
 * Nom de l'institut, sans ses commanditaires : « Ifop pour LCI et Sud Radio » → « Ifop ».
 * Les variantes d'écriture d'un même institut sont rapprochées (« Cluster17 » → « Cluster 17 »).
 */
export function instituteName(raw: string): string {
  const base = raw.split(' pour ')[0].trim();
  return base.replace(/^cluster\s*17$/i, 'Cluster 17').replace(/^harris( interactive)?$/i, 'Harris');
}

/** Instituts (regroupés par nom) avec leur nombre de sondages, par ordre alphabétique. */
export function institutes(): { name: string; count: number }[] {
  const counts = new Map<string, Set<string>>();
  for (const p of POLLS.firstRound) {
    const n = instituteName(p.institute);
    // un sondage = un institut + une date de fin de terrain (ses hypothèses ne comptent qu'une fois)
    (counts.get(n) ?? counts.set(n, new Set()).get(n)!).add(p.institute + '|' + p.fieldEnd);
  }
  return [...counts.entries()].map(([name, s]) => ({ name, count: s.size })).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

/** Intentions de vote moyennes récentes par id de candidat (pour la taille des pastilles). */
export function latestShareById(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of computePollStats()) if (s.id && !(s.id in out)) out[s.id] = s.latest;
  return out;
}
