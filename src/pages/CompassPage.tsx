import { useMemo, useState } from 'react';
import Compass from '../components/Compass';
import Agenda from '../components/Agenda';
import RecentChanges from '../components/RecentChanges';
import { Avatar } from '../components/ui';
import PositionExplainer from '../components/PositionExplainer';
import ElectionResults from '../components/ElectionResults';
import { CANDIDATES, CANDIDATE_BY_ID, driftSummary, ecoLabel, formatDate, pct, position, socLabel } from '../lib/data';
import { latestShareById } from '../lib/polls';
import { loadAnswers, userPosition } from '../lib/quiz';
import { ISSUES } from '../data/issues';
import type { Nav } from '../lib/route';
import { useTitle } from '../lib/useTitle';
import { CandidateSummary } from '../components/EasyText';

type Mode = 'programme' | 'recent';

export default function CompassPage({ nav }: { nav: Nav }) {
  useTitle(undefined);
  const [mode, setMode] = useState<Mode>('programme');
  const [sized, setSized] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [showUser, setShowUser] = useState(true);
  const shares = useMemo(() => latestShareById(), []);
  const answers = useMemo(() => loadAnswers(), []);
  const hasQuiz = Object.values(answers).filter((a) => a.value !== null).length >= 8;
  const user = hasQuiz && showUser ? userPosition(answers, ISSUES) : null;
  const withDrift = mode === 'recent';

  const sorted = useMemo(() => [...CANDIDATES].sort((a, b) => (shares[b.id] ?? -1) - (shares[a.id] ?? -1)), [shares]);
  const sel = selected ? CANDIDATE_BY_ID[selected] : null;
  const analysed = CANDIDATES.filter((c) => c.drift);
  const movers = analysed.filter((c) => driftSummary(c).moved);
  const lastAnalysis = analysed.map((c) => c.drift!.updatedAt).sort().pop();
  const model = analysed.find((c) => c.drift?.model)?.drift?.model;

  return (
    <>
      <ElectionResults />
      <h1 className="page-title">Où se situent les candidats ?</h1>
      <p className="page-sub">
        Chaque candidat déclaré est placé sur deux axes : <b>l'économie</b> (de l'intervention de l'État au libre marché) et{' '}
        <b>la société</b> (des libertés individuelles à l'autorité).
        <span className="hide-narrow"> Choisissez un candidat pour voir les mesures qui justifient sa place.</span>
      </p>
      <div className="grid-2">
        <div className="card compass-card">
          <div className="row wrap" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
            <div className="segmented" role="tablist" aria-label="Source du positionnement">
              <button role="tab" aria-selected={mode === 'programme'} className={mode === 'programme' ? 'on' : ''} onClick={() => setMode('programme')}>
                Programme
              </button>
              <button role="tab" aria-selected={mode === 'recent'} className={mode === 'recent' ? 'on' : ''} onClick={() => setMode('recent')}>
                Déclarations récentes
              </button>
            </div>
            <div className="row wrap" style={{ gap: 14 }}>
              <label className="toggle">
                <input type="checkbox" checked={sized} onChange={(e) => setSized(e.target.checked)} />
                Taille = sondages
              </label>
              {hasQuiz && (
                <label className="toggle">
                  <input type="checkbox" checked={showUser} onChange={(e) => setShowUser(e.target.checked)} />
                  Me montrer
                </label>
              )}
            </div>
          </div>

          <div className={'mode-banner ' + mode}>
            {mode === 'programme' ? (
              <>
                <b>Position « programme ».</b> Établie à partir des propositions écrites et chiffrées de chaque candidat (site de
                campagne, programme publié, entretiens programmatiques).
              </>
            ) : analysed.length === 0 ? (
              <>
                <b>Déclarations récentes.</b> L'analyse automatique des déclarations n'a pas encore été lancée.
              </>
            ) : (
              <>
                <b>Déclarations récentes</b> — analyse du {formatDate(lastAnalysis!)} des propos et articles des dernières semaines.{' '}
                {movers.length === 0 ? (
                  <>
                    <b>Aucun candidat ne s'écarte nettement de son programme</b> : la carte est donc identique à la position
                    « programme ». Le détail de l'analyse, candidat par candidat, est affiché à droite.
                  </>
                ) : (
                  <>
                    <b>
                      {movers.length} candidat{movers.length > 1 ? 's ont' : ' a'} infléchi {movers.length > 1 ? 'leur' : 'sa'} ligne
                    </b>{' '}
                    (flèche : du programme ○ vers la position actuelle ●). Les autres restent conformes à leur programme.
                  </>
                )}
              </>
            )}
          </div>

          <Compass
            candidates={CANDIDATES}
            withDrift={withDrift}
            selected={selected}
            hovered={hovered}
            onSelect={(id) => setSelected(id === selected ? null : id)}
            onHover={setHovered}
            user={user}
            sizeBy={sized ? shares : undefined}
          />
          <div className="tiny compass-foot" style={{ marginTop: 8 }}>
            Positions estimées et argumentées, de −10 à +10 sur chaque axe.{' '}
            <a href="#/methode" onClick={(e) => (e.preventDefault(), nav('methode'))}>
              Méthode
            </a>
            {withDrift && model ? ` · Analyse automatique : ${model}` : ''}
          </div>
          {!hasQuiz && (
            <div className="notice compass-foot" style={{ marginTop: 12 }}>
              Faites le <a href="#/quiz" onClick={(e) => (e.preventDefault(), nav('quiz'))}>quiz (5 min)</a> pour vous placer vous-même sur cette carte.
            </div>
          )}
        </div>

        <div className="card" style={{ alignSelf: 'start' }}>
          {sel ? (
            <SelectedPanel id={sel.id} withDrift={withDrift} share={shares[sel.id]} nav={nav} onClose={() => setSelected(null)} />
          ) : (
            <>
              <div className="section-title">
                {withDrift ? 'Ce que disent les déclarations récentes' : 'Candidats déclarés · par intentions de vote'}
              </div>
              <div className="cand-list">
                {sorted.map((c) => {
                  const d = driftSummary(c);
                  const p = position(c, withDrift);
                  return (
                    <button
                      key={c.id}
                      className={'cand-row' + (hovered === c.id ? ' on' : '')}
                      onMouseEnter={() => setHovered(c.id)}
                      onMouseLeave={() => setHovered(null)}
                      onClick={() => setSelected(c.id)}
                      style={{ border: 'none', alignItems: withDrift ? 'flex-start' : 'center' }}
                    >
                      <Avatar c={c} size={34} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="name">{c.name}</div>
                        {withDrift ? (
                          <>
                            <div className={'drift-line' + (d.moved ? ' moved' : '')}>{d.text}</div>
                            {c.drift?.note && <div className="tiny" style={{ marginTop: 2 }}>{c.drift.note}</div>}
                          </>
                        ) : (
                          <div className="party">
                            {c.partyShort} · {ecoLabel(p.eco)} · {socLabel(p.soc)}
                          </div>
                        )}
                      </div>
                      {!withDrift && shares[c.id] !== undefined && <b style={{ fontSize: 15 }}>{pct(shares[c.id], 0)}</b>}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
      <div className="spacer" />
      <Agenda />
      <div className="spacer" />
      <section className="card">
        <div className="section-title">Ce qui a bougé</div>
        <p className="small muted" style={{ marginTop: 0 }}>
          Les changements de position notés ces dernières semaines : sur la boussole (d'après les déclarations récentes) et sujet par
          sujet.
        </p>
        <RecentChanges />
      </section>
    </>
  );
}

function SelectedPanel({ id, withDrift, share, nav, onClose }: { id: string; withDrift: boolean; share?: number; nav: Nav; onClose: () => void }) {
  const c = CANDIDATE_BY_ID[id];
  const p = position(c, withDrift);
  const d = driftSummary(c);
  return (
    <div>
      <button className="back" onClick={onClose}>
        ← Tous les candidats
      </button>
      <div className="row" style={{ gap: 14 }}>
        <Avatar c={c} size={56} />
        <div>
          <h2 style={{ fontSize: 24 }}>{c.name}</h2>
          <div className="muted small">{c.party}</div>
          {share !== undefined && (
            <div className="small" style={{ marginTop: 2 }}>
              ≈ <b>{pct(share)}</b> d'intentions de vote (moyenne)
            </div>
          )}
        </div>
      </div>
      <CandidateSummary c={c} className="lede" />
      {withDrift && (
        <div className={'mode-banner recent'} style={{ marginTop: 12 }}>
          <b>{d.text}.</b> {c.drift?.note}
          {c.drift && <div className="tiny">Analyse automatique du {formatDate(c.drift.updatedAt)}</div>}
        </div>
      )}
      <div className="spacer" />
      <PositionExplainer c={c} axis="eco" value={p.eco} base={withDrift ? c.eco : undefined} limit={3} />
      <div className="spacer" />
      <PositionExplainer c={c} axis="soc" value={p.soc} base={withDrift ? c.soc : undefined} limit={3} />
      <div className="spacer" />
      <button className="btn primary" style={{ width: '100%' }} onClick={() => nav('candidats', c.id)}>
        Voir la fiche complète →
      </button>
    </div>
  );
}
