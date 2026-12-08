import { useMemo, useState } from 'react';
import Compass from '../components/Compass';
import { Avatar, AxisMeter } from '../components/ui';
import { CANDIDATES, CANDIDATE_BY_ID, ecoLabel, formatDate, position, socLabel } from '../lib/data';
import { latestShareById } from '../lib/polls';
import { loadAnswers, userPosition } from '../lib/quiz';
import { ISSUES } from '../data/issues';
import type { Nav } from '../App';

export default function CompassPage({ nav }: { nav: Nav }) {
  const [withDrift, setWithDrift] = useState(() => CANDIDATES.some((c) => c.drift));
  const [sized, setSized] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [showUser, setShowUser] = useState(true);
  const shares = useMemo(() => latestShareById(), []);
  const answers = useMemo(() => loadAnswers(), []);
  const hasQuiz = Object.values(answers).filter((a) => a.value !== null).length >= 8;
  const user = hasQuiz && showUser ? userPosition(answers, ISSUES) : null;

  const sorted = useMemo(() => [...CANDIDATES].sort((a, b) => (shares[b.id] ?? -1) - (shares[a.id] ?? -1)), [shares]);
  const sel = selected ? CANDIDATE_BY_ID[selected] : null;
  const anyDrift = CANDIDATES.some((c) => c.drift);

  return (
    <>
      <h1 className="page-title">Où se situent les candidats ?</h1>
      <p className="page-sub">
        Chaque candidat est placé selon son <b>programme</b> et ses <b>déclarations récentes</b> sur deux axes : l'économie (de
        l'intervention de l'État au libre marché) et la société (des libertés individuelles à l'autorité et la fermeté). Cliquez sur un
        candidat pour comprendre pourquoi il est placé là.
      </p>
      <div className="grid-2">
        <div className="card">
          <div className="row wrap" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
            <div className="segmented" role="tablist">
              <button className={!withDrift ? 'on' : ''} onClick={() => setWithDrift(false)}>
                Programme
              </button>
              <button className={withDrift ? 'on' : ''} onClick={() => setWithDrift(true)} disabled={!anyDrift} title={!anyDrift ? 'Pas encore de données' : ''}>
                + Déclarations récentes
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
          <Compass
            candidates={CANDIDATES}
            withDrift={withDrift && anyDrift}
            selected={selected}
            hovered={hovered}
            onSelect={(id) => setSelected(id === selected ? null : id)}
            onHover={setHovered}
            user={user}
            sizeBy={sized ? shares : undefined}
          />
          <div className="tiny" style={{ marginTop: 8 }}>
            {withDrift && anyDrift
              ? 'Les flèches pointillées montrent le déplacement entre la position du programme (cercle pointillé) et la position tenant compte des déclarations des dernières semaines.'
              : 'Position établie à partir du programme et des propositions publiques du candidat.'}{' '}
            <a href="#/methode" onClick={(e) => (e.preventDefault(), nav('methode'))}>
              Méthode
            </a>
          </div>
          {!hasQuiz && (
            <div className="notice" style={{ marginTop: 12 }}>
              💡 Faites le <a href="#/quiz" onClick={(e) => (e.preventDefault(), nav('quiz'))}>quiz (5 min)</a> pour vous placer vous-même sur cette carte.
            </div>
          )}
        </div>

        <div className="card" style={{ alignSelf: 'start' }}>
          {sel ? (
            <SelectedPanel id={sel.id} withDrift={withDrift} share={shares[sel.id]} nav={nav} onClose={() => setSelected(null)} />
          ) : (
            <>
              <div className="section-title">Candidats {Object.keys(shares).length > 0 && '· par intentions de vote'}</div>
              <div className="cand-list">
                {sorted.map((c) => (
                  <button
                    key={c.id}
                    className={'cand-row' + (hovered === c.id ? ' on' : '')}
                    onMouseEnter={() => setHovered(c.id)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => setSelected(c.id)}
                    style={{ border: 'none' }}
                  >
                    <Avatar c={c} size={34} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="name">{c.name}</div>
                      <div className="party">
                        {c.partyShort} · {c.status}
                      </div>
                    </div>
                    {shares[c.id] !== undefined && <b style={{ fontSize: 15 }}>{shares[c.id].toFixed(0)}%</b>}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

function SelectedPanel({ id, withDrift, share, nav, onClose }: { id: string; withDrift: boolean; share?: number; nav: Nav; onClose: () => void }) {
  const c = CANDIDATE_BY_ID[id];
  const p = position(c, withDrift);
  return (
    <div>
      <button className="back" onClick={onClose}>
        ← Tous les candidats
      </button>
      <div className="row" style={{ gap: 14 }}>
        <Avatar c={c} size={56} />
        <div>
          <h2 style={{ fontSize: 22 }}>{c.name}</h2>
          <div className="muted small">
            {c.party} · <i>{c.status}</i>
          </div>
          {share !== undefined && <div className="small" style={{ marginTop: 2 }}>≈ <b>{share.toFixed(1)} %</b> d'intentions de vote (moyenne)</div>}
        </div>
      </div>
      <div className="spacer" />
      <div className="section-title">Économie · {ecoLabel(p.eco)}</div>
      <AxisMeter value={p.eco} color={c.color} left="Social / État" right="Libéral / marché" />
      <p className="small muted">{c.ecoWhy}</p>
      <div className="section-title">Société · {socLabel(p.soc)}</div>
      <AxisMeter value={p.soc} color={c.color} left="Progressiste" right="Ferme / conservateur" />
      <p className="small muted">{c.socWhy}</p>
      {withDrift && c.drift && (
        <div className="notice small" style={{ marginBottom: 12 }}>
          <b>Évolution récente :</b> {c.drift.note}
          <div className="tiny">Analyse automatique des déclarations · {formatDate(c.drift.updatedAt)}</div>
        </div>
      )}
      <div className="section-title">Propositions phares</div>
      <ul className="small" style={{ paddingLeft: 18, marginTop: 0 }}>
        {c.proposals.slice(0, 4).map((pr, i) => (
          <li key={i}>{pr.text}</li>
        ))}
      </ul>
      <button className="btn primary" style={{ width: '100%' }} onClick={() => nav('candidats', c.id)}>
        Voir la fiche complète →
      </button>
    </div>
  );
}
