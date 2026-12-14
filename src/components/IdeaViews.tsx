import { Fragment } from 'react';
import { ISSUES, THEMES } from '../data/issues';
import { CANDIDATES, CANDIDATE_BY_ID } from '../lib/data';
import { stanceLabel } from '../lib/quiz';
import { hrefFor } from '../lib/route';
import { Avatar, StanceBar } from './ui';
import type { Candidate, Issue } from '../types';
import { setOrder, useCandOrder } from '../lib/order';
import { SharePage } from './SharePage';

/** Choix de l'ordre des candidats (sondages ou alphabétique), commun à toutes les pages. */
export function OrderToggle() {
  const order = useCandOrder();
  return (
    <div className="order-toggle">
      <span className="small muted">Ordre des candidats :</span>
      <div className="segmented" role="group" aria-label="Ordre des candidats">
        <button className={order === 'sondages' ? 'on' : ''} aria-pressed={order === 'sondages'} onClick={() => setOrder('sondages')}>
          Sondages
        </button>
        <button className={order === 'alpha' ? 'on' : ''} aria-pressed={order === 'alpha'} onClick={() => setOrder('alpha')}>
          Alphabétique
        </button>
      </div>
    </div>
  );
}

/** « Marine Le Pen » → « Le Pen », « Dominique de Villepin » → « de Villepin ». */
export const shortName = (c: Pick<Candidate, 'name'>) => c.name.split(' ').slice(1).join(' ') || c.name;

type StanceKey = 'pp' | 'p' | 'z' | 'n' | 'nn' | 'unk';
function stanceKey(v: number | undefined): StanceKey {
  if (v === undefined) return 'unk';
  if (v >= 1.5) return 'pp';
  if (v >= 0.5) return 'p';
  if (v > -0.5) return 'z';
  if (v > -1.5) return 'n';
  return 'nn';
}
const SYMBOL: Record<StanceKey, string> = { pp: '++', p: '+', z: '=', n: '−', nn: '−−', unk: '?' };
const LEGEND: { k: StanceKey; label: string }[] = [
  { k: 'pp', label: 'Fortement pour' },
  { k: 'p', label: 'Plutôt pour' },
  { k: 'z', label: 'Partagé / ambigu' },
  { k: 'n', label: 'Plutôt contre' },
  { k: 'nn', label: 'Fortement contre' },
  { k: 'unk', label: 'Position inconnue' },
];

const isFor = (v: number | undefined) => v !== undefined && v >= 0.5;
const isAgainst = (v: number | undefined) => v !== undefined && v <= -0.5;

function StanceLegend() {
  return (
    <div className="sm-legend" aria-label="Légende">
      {LEGEND.map((l) => (
        <span key={l.k}>
          <span className={'sm-cell ' + l.k} aria-hidden="true">
            {SYMBOL[l.k]}
          </span>
          {l.label}
        </span>
      ))}
    </div>
  );
}

/** Tableau idées × candidats : une ligne par idée, une colonne par candidat. */
export function StanceMatrix({ list, order }: { list: Issue[]; order: Candidate[] }) {
  const themes = THEMES.filter((t) => list.some((i) => i.theme === t));
  return (
    <>
      <p className="small muted" style={{ margin: '0 0 10px' }}>
        Une ligne par idée, une colonne par candidat. Touchez une idée pour ouvrir son dossier, un candidat pour voir toutes ses
        positions.
      </p>
      <OrderToggle />
      <StanceLegend />
      <div className="scroll-hint" aria-hidden="true">
        Faites glisser le tableau pour voir tous les candidats →
      </div>
      <div className="table-scroll sm-scroll" tabIndex={0} role="region" aria-label="Tableau des positions">
        <table className="stance-matrix">
          <thead>
            <tr>
              <th className="sm-idea" scope="col">
                Idée
              </th>
              {order.map((c) => (
                <th key={c.id} scope="col" className="sm-cand">
                  <a href={hrefFor('idees', 'par-candidat,' + c.id)} title={`Toutes les positions de ${c.name}`}>
                    <Avatar c={c} size={30} />
                    <span>{shortName(c)}</span>
                  </a>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {themes.map((t) => (
              <Fragment key={t}>
                <tr className="sm-theme">
                  <th colSpan={order.length + 1} scope="colgroup">
                    <span>{t}</span>
                  </th>
                </tr>
                {list
                  .filter((i) => i.theme === t)
                  .map((i) => {
                    const pour = order.filter((c) => isFor(c.issues[i.key])).length;
                    const contre = order.filter((c) => isAgainst(c.issues[i.key])).length;
                    return (
                      <tr key={i.key}>
                        <th scope="row" className="sm-idea">
                          <a href={hrefFor('idees', i.key)}>{i.title}</a>
                          <span className="sm-count">
                            <span className="pos">{pour} pour</span> · <span className="neg">{contre} contre</span>
                          </span>
                        </th>
                        {order.map((c) => {
                          const v = c.issues[i.key];
                          const k = stanceKey(v);
                          return (
                            <td key={c.id}>
                              <span className={'sm-cell ' + k} title={`${c.name} : ${stanceLabel(v).toLowerCase()}`} aria-label={`${c.name} : ${stanceLabel(v)}`} role="img">
                                {SYMBOL[k]}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

const GROUPS = [
  { key: 'pour', label: 'Idées soutenues', cls: 'pos', test: isFor },
  { key: 'partage', label: 'Position partagée ou ambiguë', cls: '', test: (v: number | undefined) => v !== undefined && v > -0.5 && v < 0.5 },
  { key: 'contre', label: 'Idées rejetées', cls: 'neg', test: isAgainst },
  { key: 'inconnu', label: 'Position inconnue', cls: '', test: (v: number | undefined) => v === undefined },
] as const;

/** Un candidat, et ses positions idée par idée : celles qu'il soutient, puis celles qu'il rejette. */
export function ByCandidate({ cid, order }: { cid?: string; order: Candidate[] }) {
  const c = (cid && CANDIDATE_BY_ID[cid]) || order[0];
  const nFor = ISSUES.filter((i) => isFor(c.issues[i.key])).length;
  const nAgainst = ISSUES.filter((i) => isAgainst(c.issues[i.key])).length;
  return (
    <>
      <OrderToggle />
      <nav className="cand-picker" aria-label="Choisir un candidat">
        {order.map((x) => (
          <a key={x.id} href={hrefFor('idees', 'par-candidat,' + x.id)} className={'cand-pick' + (x.id === c.id ? ' on' : '')} aria-current={x.id === c.id ? 'page' : undefined}>
            <Avatar c={x} size={40} />
            <span>{shortName(x)}</span>
          </a>
        ))}
      </nav>

      <div className="cand-head" style={{ ['--c' as string]: c.color }}>
        <Avatar c={c} size={64} />
        <div>
          <div className="kicker">{c.party}</div>
          <h2 className="cand-name">{c.name}</h2>
          <p className="small muted" style={{ margin: '4px 0 10px' }}>
            Pour <b>{nFor}</b> des {ISSUES.length} idées, contre <b>{nAgainst}</b>.
          </p>
          <div className="row wrap" style={{ gap: 8 }}>
            <a className="btn" href={hrefFor('candidats', c.id)}>
              Sa fiche complète
            </a>
            <a className="btn" href={hrefFor('comparer', c.id)}>
              Comparer avec un autre candidat
            </a>
            <SharePage path={`c/${c.id}/`} title={c.name} text={`${c.name} : positions, mesures et sondages.`} />
          </div>
        </div>
      </div>

      {GROUPS.map((g) => {
        const items = ISSUES.filter((i) => g.test(c.issues[i.key])).sort((a, b) => Math.abs(c.issues[b.key] ?? 0) - Math.abs(c.issues[a.key] ?? 0));
        if (!items.length) return null;
        return (
          <section key={g.key} className="cand-group">
            <h3 className={'camp-label ' + g.cls}>
              {g.label} · {items.length}
            </h3>
            {items.map((i) => {
              const v = c.issues[i.key];
              const measures = c.proposals.filter((p) => p.issue === i.key).slice(0, 2);
              const allies = g.key === 'pour' || g.key === 'contre' ? CANDIDATES.filter((o) => o.id !== c.id && g.test(o.issues[i.key])) : [];
              return (
                <a key={i.key} className="cand-idea" href={hrefFor('idees', i.key)}>
                  <span className="ci-main">
                    <span className="ci-theme">{i.theme}</span>
                    <span className="ci-title">{i.title}</span>
                    {measures.length > 0 && (
                      <ul className="ci-measures">
                        {measures.map((m, k) => (
                          <li key={k}>{m.text}</li>
                        ))}
                      </ul>
                    )}
                    {g.key !== 'inconnu' && c.issuesConfidence?.[i.key] === 'faible' && (
                      <span className="tiny">Peu de déclarations explicites : position déduite de sa ligne générale.</span>
                    )}
                  </span>
                  <span className="ci-side">
                    <span className="ci-stance">
                      <StanceBar v={v} />
                      <span className="stance-label">{stanceLabel(v)}</span>
                    </span>
                    {allies.length > 0 && (
                      <span className="ci-allies" title={allies.map((o) => o.name).join(', ')}>
                        <span className="tiny">Sur la même ligne :</span>
                        <span className="avatars">
                          {allies.map((o) => (
                            <Avatar key={o.id} c={o} size={20} />
                          ))}
                        </span>
                      </span>
                    )}
                  </span>
                </a>
              );
            })}
          </section>
        );
      })}
    </>
  );
}
