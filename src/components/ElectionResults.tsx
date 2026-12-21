import { CANDIDATE_BY_ID, CONTEXT, pct, textOn } from '../lib/data';
import { hrefFor } from '../lib/route';
import { Avatar } from './ui';

/**
 * Soirée électorale : dès que des résultats sont saisis dans candidates.json (context.results), ils passent en tête
 * de la boussole et des sondages, à la place des projections. Rien ne s'affiche avant.
 */
export default function ElectionResults() {
  const list = CONTEXT?.results ?? [];
  const r = list[list.length - 1];
  if (!r) return null;
  const rows = Object.entries(r.scores)
    .map(([id, v]) => ({ id, v, c: CANDIDATE_BY_ID[id] }))
    .sort((a, b) => b.v - a.v);
  const max = Math.max(...rows.map((x) => x.v), 1);
  return (
    <section className="card election-results" aria-labelledby="results-title" style={{ marginBottom: 20 }}>
      <div className="row wrap" style={{ justifyContent: 'space-between', gap: 8 }}>
        <h2 className="section-title" id="results-title" style={{ margin: 0 }}>
          {r.round === 1 ? 'Premier tour' : 'Second tour'} : {r.final ? 'résultats officiels' : 'premiers résultats'}
        </h2>
        <span className={'badge ' + (r.final ? 'succes' : 'neutral')}>{r.final ? 'Définitif' : 'Provisoire'}</span>
      </div>
      <p className="tiny" style={{ margin: '6px 0 12px' }}>
        {r.label}
        {r.turnout !== undefined ? ` · participation ${pct(r.turnout)}` : ''}
        {r.source && (
          <>
            {' · '}
            <a href={r.source} target="_blank" rel="noreferrer">
              source
            </a>
          </>
        )}
      </p>
      {rows.map(({ id, v, c }, i) => (
        <div key={id} className="chance-row">
          {c ? (
            <a href={hrefFor('candidats', id)} className="chance-who">
              <Avatar c={c} size={26} />
              <span>{i < 2 && r.round === 1 ? <b>{c.name}</b> : c.name}</span>
            </a>
          ) : (
            <span className="chance-who">{id}</span>
          )}
          <span className="bar chance-bar" aria-hidden="true">
            <span style={{ width: `${(v / max) * 100}%`, background: c?.color ?? 'var(--text-3)', color: c ? textOn(c.color) : undefined }} />
          </span>
          <b className="chance-val">{pct(v)}</b>
        </div>
      ))}
      {!r.final && (
        <p className="tiny" style={{ marginBottom: 0 }}>
          Résultats non définitifs : ils évoluent pendant le dépouillement. Les résultats officiels sont proclamés par le Conseil
          constitutionnel.
        </p>
      )}
    </section>
  );
}
