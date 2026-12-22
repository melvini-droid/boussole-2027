import { useMemo, useState } from 'react';
import { shareDuel } from '../lib/shareCompare';
import { Avatar, StanceBar } from '../components/ui';
import { CANDIDATES, CANDIDATE_BY_ID, ecoLabel, fmtScore, pct, socLabel } from '../lib/data';
import { computePollStats } from '../lib/polls';
import { getOrder, sortCandidates } from '../lib/order';
import { stanceLabel } from '../lib/quiz';
import { ISSUES, THEMES } from '../data/issues';
import type { Candidate } from '../types';
import { hrefFor, type Nav } from '../lib/route';
import { useTitle } from '../lib/useTitle';

/** Paire de candidats lue dans l'adresse : #/comparer/<id1>,<id2>. Par défaut : les deux premiers des sondages. */
function parsePair(id: string | undefined, fallback: string[]): [string, string] {
  const [a, b] = (id ?? '').split(',').filter((x) => CANDIDATE_BY_ID[x]);
  const first = a ?? fallback[0];
  const second = b && b !== first ? b : fallback.find((x) => x !== first)!;
  return [first, second];
}

type Verdict = 'accord' | 'proche' | 'oppose' | 'inconnu';
function compareStance(a: number | undefined, b: number | undefined): Verdict {
  if (a === undefined || b === undefined) return 'inconnu';
  const gap = Math.abs(a - b);
  if (gap >= 2.5 || (a >= 0.5 && b <= -0.5) || (a <= -0.5 && b >= 0.5)) return 'oppose';
  if (gap <= 0.5) return 'accord';
  return 'proche';
}
const VERDICT_LABEL: Record<Verdict, string> = {
  accord: 'Même position',
  proche: 'Nuance',
  oppose: 'Opposés',
  inconnu: 'Non comparable',
};

export default function ComparePage({ nav, id }: { nav: Nav; id?: string }) {
  const stats = useMemo(() => computePollStats(), []);
  const byPolls = useMemo(
    () => [...CANDIDATES].sort((x, y) => (stats.find((s) => s.id === y.id)?.latest ?? -1) - (stats.find((s) => s.id === x.id)?.latest ?? -1)).map((c) => c.id),
    [stats],
  );
  // Liste des sélecteurs : ordre choisi par l'utilisateur (le duo par défaut reste celui des deux premiers des sondages).
  const options = useMemo(() => {
    const share = Object.fromEntries(stats.filter((s) => s.id).map((s) => [s.id as string, s.latest]));
    return sortCandidates(CANDIDATES, getOrder(), share).map((c) => c.id);
  }, [stats]);
  const [aId, bId] = parsePair(id, byPolls);
  const a = CANDIDATE_BY_ID[aId];
  const b = CANDIDATE_BY_ID[bId];
  useTitle(`${a.name} ou ${b.name} ?`);

  const rows = ISSUES.map((is) => ({ is, va: a.issues[is.key], vb: b.issues[is.key], v: compareStance(a.issues[is.key], b.issues[is.key]) }));
  const count = (v: Verdict) => rows.filter((r) => r.v === v).length;
  const set = (which: 0 | 1, cid: string) => nav('comparer', which === 0 ? `${cid},${bId === cid ? aId : bId}` : `${aId === cid ? bId : aId},${cid}`);

  return (
    <>
      <a className="back page-back" href={hrefFor('candidats')}>
        ← Tous les candidats
      </a>
      <h1 className="page-title">Comparer deux candidats</h1>
      <p className="page-sub">Leurs positions côte à côte, sujet par sujet, avec les points d'accord et les vraies lignes de fracture.</p>

      <div className="compare-head" data-nav-anchor>
        {[a, b].map((c, i) => (
          <div key={i} className="compare-pick" style={{ ['--c' as string]: c.color }}>
            <Avatar c={c} size={64} />
            <label className="compare-select">
              <span className="sr-only">{i === 0 ? 'Premier candidat' : 'Second candidat'}</span>
              <select className="search" value={c.id} onChange={(e) => set(i as 0 | 1, e.target.value)}>
                {options.map((cid) => (
                  <option key={cid} value={cid}>
                    {CANDIDATE_BY_ID[cid].name}
                  </option>
                ))}
              </select>
            </label>
            <div className="small muted">{c.party}</div>
            <Facts c={c} share={stats.find((s) => s.id === c.id)?.latest} />
            <a className="small" href={hrefFor('candidats', c.id)}>
              Fiche complète →
            </a>
          </div>
        ))}
        <button className="compare-swap" onClick={() => nav('comparer', `${bId},${aId}`)} aria-label="Échanger les deux candidats" title="Échanger">
          ⇄
        </button>
      </div>

      <div className="compare-score">
        <span className="badge succes">{count('accord')} même position</span>
        <span className="badge neutral">{count('proche')} nuances</span>
        <span className="badge echec">{count('oppose')} opposés</span>
        {count('inconnu') > 0 && <span className="tiny">{count('inconnu')} sujet(s) sans position connue de l'un des deux</span>}
        <ShareDuelButton
          input={{
            a: { name: a.name, party: a.party, color: a.color },
            b: { name: b.name, party: b.party, color: b.color },
            same: count('accord'),
            close: count('proche'),
            opposed: count('oppose'),
            fractures: rows.filter((r) => r.v === 'oppose').map((r) => r.is.title),
            url: location.origin + location.pathname + hrefFor('comparer', `${aId},${bId}`),
          }}
        />
        <button className="btn no-print" onClick={() => window.print()} title="Imprimer ce comparatif, ou l'enregistrer en PDF depuis la fenêtre d'impression">
          Imprimer / PDF
        </button>
      </div>

      {THEMES.map((theme) => {
        const list = rows.filter((r) => r.is.theme === theme);
        if (!list.length) return null;
        return (
          <section key={theme} className="compare-theme">
            <h2 className="block-title">{theme}</h2>
            {list.map(({ is, va, vb, v }) => (
              <div key={is.key} className={'compare-row ' + v}>
                <a className="compare-issue" href={hrefFor('idees', is.key)}>
                  {is.title}
                </a>
                <div className="compare-side">
                  <StanceBar v={va} />
                  <span className="tiny">{stanceLabel(va)}</span>
                </div>
                <div className="compare-side">
                  <StanceBar v={vb} />
                  <span className="tiny">{stanceLabel(vb)}</span>
                </div>
                <span className={'compare-verdict ' + v}>{VERDICT_LABEL[v]}</span>
              </div>
            ))}
          </section>
        );
      })}

      <h2 className="block-title">Leurs mesures phares</h2>
      <div className="grid-2 even">
        {[a, b].map((c) => (
          <div key={c.id} className="card">
            <div className="section-title">{c.name}</div>
            {(c.proposals.filter((p) => p.flagship).length ? c.proposals.filter((p) => p.flagship) : c.proposals.slice(0, 3)).map((p, i) => (
              <div key={i} className="proposal">
                <span className="theme-tag">{p.theme}</span>
                <span className="small">{p.text}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <p className="tiny" style={{ marginTop: 16 }}>
        Positions estimées de −2 (contre) à +2 (pour) à partir des programmes et déclarations ; voir la page Méthode.
      </p>
    </>
  );
}

function Facts({ c, share }: { c: Candidate; share?: number }) {
  return (
    <dl className="compare-facts">
      <div>
        <dt>Sondages</dt>
        <dd>{share !== undefined ? pct(share) : '—'}</dd>
      </div>
      <div>
        <dt>Économie</dt>
        <dd>
          {ecoLabel(c.eco)} <span className="tiny">{fmtScore(c.eco)}</span>
        </dd>
      </div>
      <div>
        <dt>Société</dt>
        <dd>
          {socLabel(c.soc)} <span className="tiny">{fmtScore(c.soc)}</span>
        </dd>
      </div>
    </dl>
  );
}

/** Partager ce comparatif : image (bilan et fractures) et lien vers ce duel précis. */
function ShareDuelButton({ input }: { input: Parameters<typeof shareDuel>[0] }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <>
      <button
        className="btn no-print"
        style={{ marginLeft: 'auto' }}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMsg(null);
          const r = await shareDuel(input);
          setBusy(false);
          setMsg(r === 'copied' ? 'Texte copié et image téléchargée.' : r === 'downloaded' ? 'Image téléchargée.' : r === 'failed' ? 'Partage indisponible sur cet appareil.' : null);
        }}
      >
        {busy ? 'Préparation…' : 'Partager ce comparatif'}
      </button>
      {msg && (
        <span className="tiny" role="status">
          {msg}
        </span>
      )}
    </>
  );
}
