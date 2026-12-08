import { useMemo } from 'react';
import { Avatar, AxisMeter, Delta, StancePill } from '../components/ui';
import Compass from '../components/Compass';
import { CANDIDATES, CANDIDATE_BY_ID, ecoLabel, formatDate, NEWS, position, socLabel } from '../lib/data';
import { computePollStats } from '../lib/polls';
import { ISSUES, ISSUE_BY_KEY } from '../data/issues';
import type { Nav } from '../App';

export default function CandidatesPage({ nav, id }: { nav: Nav; id?: string }) {
  const stats = useMemo(() => computePollStats(), []);
  if (id && CANDIDATE_BY_ID[id]) return <CandidateDetail id={id} nav={nav} stats={stats} />;
  const shareOf = (cid: string) => stats.find((s) => s.id === cid);
  const sorted = [...CANDIDATES].sort((a, b) => (shareOf(b.id)?.latest ?? -1) - (shareOf(a.id)?.latest ?? -1));

  return (
    <>
      <h1 className="page-title">Les candidats</h1>
      <p className="page-sub">
        Programme, propositions clés, déclarations récentes et dynamique dans les sondages. Les candidatures ne seront officielles
        qu'après validation des 500 parrainages par le Conseil constitutionnel (mars 2027).
      </p>
      <div className="cand-grid">
        {sorted.map((c) => {
          const s = shareOf(c.id);
          const p = position(c, true);
          return (
            <button key={c.id} className="cand-card" onClick={() => nav('candidats', c.id)}>
              <span className="stripe" style={{ background: c.color }} />
              <div className="row">
                <Avatar c={c} size={46} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{c.name}</div>
                  <div className="small muted">{c.partyShort}</div>
                </div>
              </div>
              <div className="row wrap" style={{ gap: 6 }}>
                <span className={'badge ' + (c.status === 'déclaré' ? 'succes' : c.status === 'pressenti' ? 'encours' : 'neutral')}>{c.status}</span>
                <span className="badge neutral">{ecoLabel(p.eco)}</span>
                <span className="badge neutral">{socLabel(p.soc)}</span>
              </div>
              <div className="small muted" style={{ flex: 1 }}>
                {c.bio}
              </div>
              {s && (
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="small">
                    Sondages : <b>{s.latest.toFixed(1)} %</b>
                  </span>
                  <span className="small">
                    <Delta v={s.delta90} /> <span className="tiny">3 mois</span>
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}

function CandidateDetail({ id, nav, stats }: { id: string; nav: Nav; stats: ReturnType<typeof computePollStats> }) {
  const c = CANDIDATE_BY_ID[id];
  const p = position(c, true);
  const s = stats.find((x) => x.id === id);
  const news = NEWS.items?.[id] ?? [];
  const byTheme = c.proposals.reduce<Record<string, typeof c.proposals>>((acc, pr) => {
    (acc[pr.theme] ??= []).push(pr);
    return acc;
  }, {});

  return (
    <>
      <button className="back" onClick={() => nav('candidats')}>
        ← Tous les candidats
      </button>
      <div className="card" style={{ borderTop: `5px solid ${c.color}` }}>
        <div className="detail-head">
          <Avatar c={c} size={76} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1 className="page-title" style={{ fontSize: 30 }}>
              {c.name}
            </h1>
            <div className="muted">
              {c.party} {c.born ? `· né(e) en ${c.born}` : ''}
            </div>
            <div className="small" style={{ marginTop: 4 }}>
              {c.role}
            </div>
            <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
              <span className={'badge ' + (c.status === 'déclaré' ? 'succes' : c.status === 'pressenti' ? 'encours' : 'neutral')}>{c.status}</span>
              <span className="tiny">{c.statusNote}</span>
            </div>
          </div>
          {s && (
            <div className="kpi" style={{ minWidth: 170 }}>
              <span className="tiny">Intentions de vote (moyenne)</span>
              <span className="value" style={{ color: c.color }}>
                {s.latest.toFixed(1)} %
              </span>
              <span className="small">
                <Delta v={s.delta30} /> <span className="tiny">sur 1 mois</span>
              </span>
              <span className="small">
                <Delta v={s.delta90} /> <span className="tiny">sur 3 mois</span>
              </span>
            </div>
          )}
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>
          {c.bio}
        </p>
      </div>

      <div className="spacer" />
      <div className="grid-2">
        <div className="card">
          <div className="section-title">Positionnement</div>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Économie : {ecoLabel(p.eco)}</div>
          <AxisMeter value={p.eco} color={c.color} left="Social / État" right="Libéral / marché" />
          <p className="small muted">{c.ecoWhy}</p>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Société : {socLabel(p.soc)}</div>
          <AxisMeter value={p.soc} color={c.color} left="Progressiste / permissif" right="Ferme / conservateur" />
          <p className="small muted">{c.socWhy}</p>
          {c.drift && (
            <div className="notice small">
              <b>Ce qui a bougé récemment :</b> {c.drift.note}
              <div className="tiny">Mis à jour le {formatDate(c.drift.updatedAt)}</div>
            </div>
          )}
        </div>
        <div className="card">
          <Compass candidates={CANDIDATES} withDrift selected={id} hovered={id} compact />
        </div>
      </div>

      <div className="spacer" />
      <div className="card">
        <div className="section-title">Ce qu'il / elle propose</div>
        {Object.entries(byTheme).map(([theme, list]) => (
          <div key={theme}>
            {list.map((pr, i) => (
              <div key={i} className="proposal">
                <span className="theme-tag">{i === 0 ? theme : ''}</span>
                <div style={{ flex: 1 }}>
                  {pr.text}
                  {pr.issue && ISSUE_BY_KEY[pr.issue] && (
                    <>
                      {' '}
                      <a href={'#/idees/' + pr.issue} onClick={(e) => (e.preventDefault(), nav('idees', pr.issue))} className="small">
                        → Comprendre & précédents
                      </a>
                    </>
                  )}
                  {pr.source && (
                    <>
                      {' '}
                      <a href={pr.source} target="_blank" rel="noreferrer" className="tiny">
                        [source]
                      </a>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}
        {c.proposalsNote && <div className="tiny" style={{ marginTop: 10 }}>ℹ️ {c.proposalsNote}</div>}
      </div>

      <div className="spacer" />
      <div className="card">
        <div className="section-title">Sa position sur les grands sujets</div>
        <div className="stance-grid">
          {ISSUES.filter((is) => c.issues[is.key] !== undefined).map((is) => (
            <a
              key={is.key}
              href={'#/idees/' + is.key}
              className="stance"
              onClick={(e) => (e.preventDefault(), nav('idees', is.key))}
              style={{ color: 'inherit', textDecoration: 'none' }}
            >
              <span>
                {is.title}
                {c.issuesConfidence?.[is.key] === 'faible' && (
                  <span className="tiny" title="Position estimée avec une fiabilité faible (peu de déclarations explicites)">
                    {' '}
                    (estimation)
                  </span>
                )}
              </span>
              <StancePill v={c.issues[is.key]} />
            </a>
          ))}
        </div>
      </div>

      <div className="spacer" />
      <div className="grid-2">
        <div className="card">
          <div className="section-title">Déclarations marquantes</div>
          <div className="timeline">
            {[...c.statements]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((st, i) => (
                <div key={i} className="item">
                  <div className="tiny">
                    {st.approx ? 'vers ' : ''}
                    {formatDate(st.date, st.date.length <= 7 ? { month: 'long', year: 'numeric' } : undefined)} {st.outlet ? `· ${st.outlet}` : ''}
                    {st.paraphrase ? ' · propos résumés' : ''}
                  </div>
                  <div className="small">
                    {st.text}{' '}
                    {st.url && (
                      <a href={st.url} target="_blank" rel="noreferrer" className="tiny">
                        [lien]
                      </a>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
        <div className="card">
          <div className="section-title">Dans l'actualité (mis à jour automatiquement)</div>
          {news.length === 0 ? (
            <div className="small muted">Aucun article récupéré pour l'instant. Le flux est actualisé chaque jour.</div>
          ) : (
            news.slice(0, 10).map((n, i) => (
              <div key={i} className="news-item">
                <a href={n.url} target="_blank" rel="noreferrer" className="small" style={{ fontWeight: 600 }}>
                  {n.title}
                </a>
                <span className="tiny">
                  {formatDate(n.date)} {n.source ? `· ${n.source}` : ''}
                </span>
              </div>
            ))
          )}
          {NEWS.updatedAt && <div className="tiny" style={{ marginTop: 8 }}>Dernière actualisation : {formatDate(NEWS.updatedAt)}</div>}
        </div>
      </div>
    </>
  );
}
