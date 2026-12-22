import data from '../data/past-elections.json';
import { formatDate, num, pct } from '../lib/format';

export interface Election {
  year: number;
  firstRound: string;
  source: string;
  resultsSource: string;
  results: Record<string, number>;
  snapshots: { daysBefore: number; date: string; windowDays: number; polls: number; values: Record<string, number> }[];
}
export const ELECTIONS = data.elections as unknown as Election[];

const surname = (n: string) => n.split(' ').slice(-1)[0];

/** Écart moyen (en points) entre la moyenne des sondages et le résultat, sur les candidats affichés. */
export function meanError(e: Pick<Election, 'results' | 'snapshots'>, daysBefore: number) {
  const snap = e.snapshots.find((s) => s.daysBefore === daysBefore);
  if (!snap) return null;
  const gaps = Object.entries(e.results)
    .map(([n, r]) => snap.values[n] !== undefined ? Math.abs(snap.values[n] - r) : null)
    .filter((g): g is number => g !== null);
  return gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : null;
}

function story(e: Election) {
  const first = e.snapshots[0];
  const values = first.values;
  const leader = Object.entries(values).sort((a, b) => b[1] - a[1])[0];
  const ranking = Object.entries(e.results).sort((a, b) => b[1] - a[1]).map(([n]) => n);
  if (!leader) return null;
  const rank = ranking.indexOf(leader[0]) + 1;
  return rank === 1
    ? `À ${first.daysBefore} jours du vote, ${leader[0]} menait déjà dans les sondages (${pct(leader[1])}) et a terminé en tête.`
    : `À ${first.daysBefore} jours du vote, ${leader[0]} menait dans les sondages (${pct(leader[1])}) ; à l’arrivée : ${rank}ᵉ place.`;
}

function Table({ e }: { e: Election }) {
  const names = Object.keys(e.results);
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label={`Sondages et résultats ${e.year}`}>
      <table className="poll-table past-table">
        <thead>
          <tr>
            <th scope="col">{e.year}</th>
            {e.snapshots.map((s) => (
              <th key={s.daysBefore} scope="col" title={`Moyenne des ${s.polls} sondages publiés dans les ${s.windowDays} jours avant le ${formatDate(s.date)}`}>
                J−{s.daysBefore}
              </th>
            ))}
            <th scope="col">Résultat</th>
          </tr>
        </thead>
        <tbody>
          {names.map((n) => {
            const r = e.results[n];
            return (
              <tr key={n}>
                <td>{surname(n)}</td>
                {e.snapshots.map((s) => {
                  const v = s.values[n];
                  const gap = v === undefined ? null : v - r;
                  return (
                    <td key={s.daysBefore} className={gap === null ? '' : Math.abs(gap) >= 5 ? 'gap-big' : Math.abs(gap) >= 2 ? 'gap-mid' : 'gap-ok'}>
                      {v === undefined ? '–' : num(v)}
                      {gap !== null && Math.abs(gap) >= 2 && <span className="tiny"> ({gap > 0 ? '+' : '−'}{num(Math.abs(gap), 0)})</span>}
                    </td>
                  );
                })}
                <td>
                  <b>{num(r)}</b>
                </td>
              </tr>
            );
          })}
          <tr className="past-mae">
            <td className="tiny">Écart moyen</td>
            {e.snapshots.map((s) => {
              const m = meanError(e, s.daysBefore);
              return (
                <td key={s.daysBefore} className="tiny">
                  {m === null ? '–' : `${num(m)} pt`}
                </td>
              );
            })}
            <td />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** « Les sondages se trompent-ils ? » : sondages de 2017 et 2022 au même stade de la campagne, face au résultat. */
export default function PastPolls() {
  return (
    <section className="card past-polls">
      <div className="section-title">Les sondages se trompent-ils ?</div>
      <p className="small muted" style={{ marginTop: 0 }}>
        Ce que disaient les sondages lors des deux dernières présidentielles, à 120, 30 et 7 jours du 1ᵉʳ tour, comparé au résultat
        (en % des suffrages exprimés). Loin du vote, les écarts sont grands : les campagnes changent la donne. À une semaine, la
        moyenne des sondages se rapproche du résultat, sans le prédire exactement.
      </p>
      <div className="past-grid">
        {ELECTIONS.map((e) => (
          <div key={e.year}>
            <Table e={e} />
            <p className="small" style={{ margin: '8px 0 0' }}>
              {story(e)}
            </p>
          </div>
        ))}
      </div>
      <p className="tiny" style={{ marginBottom: 0 }}>
        Moyenne simple des sondages publiés dans les 30 jours (J−120) ou les 14 jours (J−30, J−7) qui précèdent, candidats ayant
        dépassé 4 %. Écart entre parenthèses quand il atteint 2 points. Sources :{' '}
        {ELECTIONS.map((e, i) => (
          <span key={e.year}>
            {i > 0 && ', '}
            <a href={e.source} target="_blank" rel="noreferrer">
              sondages {e.year}
            </a>{' '}
            (
            <a href={e.resultsSource} target="_blank" rel="noreferrer">
              résultats
            </a>
            )
          </span>
        ))}{' '}
        · {data.license}.
      </p>
    </section>
  );
}
