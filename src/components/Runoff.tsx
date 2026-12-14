import { useMemo, useState } from 'react';
import { CANDIDATE_BY_ID, position, textOn } from '../lib/data';
import { defaultTransfer, qualifyChances, runoff } from '../lib/forecast';
import { POLLS } from '../lib/pollsData';
import { hrefFor } from '../lib/route';
import type { PollStat } from '../lib/polls';
import { Avatar } from './ui';

const FIRST_ROUND = new Date(__FIRST_ROUND__ + 'T08:00:00+02:00').getTime();
const pct = (v: number) => (v >= 0.995 ? '> 99' : v < 0.005 ? '< 1' : Math.round(v * 100).toString());

/** Candidats déclarés suivis par les sondages, avec leur moyenne actuelle. */
function useField(stats: PollStat[]) {
  return useMemo(
    () =>
      stats
        .filter((s) => s.id && CANDIDATE_BY_ID[s.id])
        .map((s) => ({ id: s.id!, name: s.name, mean: s.latest, c: CANDIDATE_BY_ID[s.id!] }))
        .sort((a, b) => b.mean - a.mean),
    [stats],
  );
}

/** Chances d'accéder au second tour (simulation à partir de la moyenne des sondages). */
export function QualifyChances({ stats }: { stats: PollStat[] }) {
  const field = useField(stats);
  const days = Math.max(0, Math.round((FIRST_ROUND - Date.now()) / 86400000));
  const chances = useMemo(
    () => qualifyChances(field.map((f) => ({ id: f.id, mean: f.mean, bloc: position(f.c, true).eco })), days),
    [field, days],
  );
  const list = [...field].sort((a, b) => chances[b.id] - chances[a.id]).filter((f) => chances[f.id] >= 0.005);
  return (
    <div className="card">
      <div className="section-title">Chances d’accéder au second tour</div>
      <p className="small muted" style={{ marginTop: 0 }}>
        Sur 20 000 scénarios simulés à partir de la moyenne des sondages, part de ceux où chaque candidat finit dans les deux premiers.
        À {days} jours du vote, l’incertitude reste grande : les campagnes bougent.
      </p>
      {list.map((f) => (
        <div key={f.id} className="chance-row">
          <a href={hrefFor('candidats', f.id)} className="chance-who">
            <Avatar c={f.c} size={26} />
            <span>{f.c.name}</span>
          </a>
          <span className="bar chance-bar" aria-hidden="true">
            <span style={{ width: `${Math.max(1, chances[f.id] * 100)}%`, background: f.c.color }} />
          </span>
          <b className="chance-val">{pct(chances[f.id])} %</b>
        </div>
      ))}
      <p className="tiny" style={{ marginBottom: 0 }}>
        Estimation indicative, pas une prévision : chaque score varie autour de sa moyenne (incertitude d’autant plus grande que le
        score est élevé et le vote lointain), et les candidats proches sur l’échiquier montent ou baissent ensemble.
      </p>
    </div>
  );
}

/** Simulateur de second tour : choix des finalistes et report des voix des éliminés. */
export function RunoffSimulator({ stats }: { stats: PollStat[] }) {
  const field = useField(stats);
  const [aId, setA] = useState(field[0]?.id ?? '');
  const [bId, setB] = useState(field[1]?.id ?? '');
  const [abst, setAbst] = useState(30);
  const [custom, setCustom] = useState<Record<string, number>>({});
  const A = field.find((f) => f.id === aId) ?? field[0];
  const B = field.find((f) => f.id === bId && f.id !== A?.id) ?? field.find((f) => f.id !== A?.id);
  if (!A || !B) return null;
  const pa = position(A.c, true);
  const pb = position(B.c, true);
  const others = field.filter((f) => f.id !== A.id && f.id !== B.id);
  const toA = (id: string) => custom[id] ?? Math.round(defaultTransfer(position(CANDIDATE_BY_ID[id], true), pa, pb) * 100);
  const res = runoff({
    aShare: A.mean,
    bShare: B.mean,
    others: others.map((o) => ({ share: o.mean, toA: toA(o.id) / 100 })),
    abstention: abst / 100,
  });
  // Moyenne des derniers sondages de ce duel, s'il a été testé.
  const polled = (() => {
    const list = POLLS.secondRound
      .filter((p) => p.matchup.includes(A.name) && p.matchup.includes(B.name))
      .sort((x, y) => y.fieldEnd.localeCompare(x.fieldEnd))
      .slice(0, 4);
    if (!list.length) return null;
    const avg = (n: string) => list.reduce((s, p) => s + (p.results[n] ?? 0), 0) / list.length;
    return { a: avg(A.name), b: avg(B.name), n: list.length };
  })();
  const pick = (which: 'a' | 'b', id: string) => {
    setCustom({});
    if (which === 'a') {
      if (id === bId) setB(aId);
      setA(id);
    } else {
      if (id === aId) setA(bId);
      setB(id);
    }
  };

  return (
    <div className="card runoff">
      <div className="section-title">Simulateur de second tour</div>
      <p className="small muted" style={{ marginTop: 0 }}>
        Choisissez deux finalistes, puis réglez où vont les électeurs des éliminés. Par défaut, ils rejoignent surtout le finaliste le
        plus proche d’eux sur la boussole.
      </p>
      <div className="runoff-pick">
        {(['a', 'b'] as const).map((w) => (
          <label key={w} className="small">
            <span className="sr-only">{w === 'a' ? 'Premier finaliste' : 'Second finaliste'}</span>
            <select className="search" value={w === 'a' ? A.id : B.id} onChange={(e) => pick(w, e.target.value)}>
              {field.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.c.name} ({f.mean.toFixed(1).replace('.', ',')} %)
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <div className="runoff-result" role="status" aria-live="polite">
        <div className="runoff-bar">
          <span style={{ width: `${res.a}%`, background: A.c.color, color: textOn(A.c.color) }}>{res.a.toFixed(1).replace('.', ',')} %</span>
          <span style={{ width: `${res.b}%`, background: B.c.color, color: textOn(B.c.color) }}>{res.b.toFixed(1).replace('.', ',')} %</span>
        </div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <b>{A.c.name}</b>
          <b>{B.c.name}</b>
        </div>
        {polled ? (
          <div className="tiny">
            Pour comparaison, moyenne des {polled.n} derniers sondages de ce duel : {polled.a.toFixed(0)} % – {polled.b.toFixed(0)} %.
          </div>
        ) : (
          <div className="tiny">Ce duel n’a pas encore été testé par les instituts de sondage.</div>
        )}
      </div>

      <label className="runoff-abst small">
        Électeurs des éliminés qui s’abstiennent ou votent blanc : <b>{abst} %</b>
        <input type="range" min={0} max={80} step={5} value={abst} onChange={(e) => setAbst(+e.target.value)} />
      </label>

      <div className="runoff-others">
        {others.map((o) => {
          const v = toA(o.id);
          return (
            <div key={o.id} className="runoff-row">
              <span className="runoff-who">
                <Avatar c={o.c} size={22} />
                {o.c.name} <span className="tiny">{o.mean.toFixed(1).replace('.', ',')} %</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                // À gauche : vers le finaliste de gauche (A), comme dans la barre de résultat.
                value={100 - v}
                onChange={(e) => setCustom({ ...custom, [o.id]: 100 - +e.target.value })}
                aria-label={`Report des électeurs de ${o.c.name} : part vers ${A.c.name}`}
                aria-valuetext={`${v} % vers ${A.c.name}, ${100 - v} % vers ${B.c.name}`}
              />
              <span className="runoff-split tiny">
                {v} % · {100 - v} %
              </span>
            </div>
          );
        })}
      </div>
      <div className="row wrap" style={{ justifyContent: 'space-between', gap: 8, marginTop: 10 }}>
        <span className="tiny">
          Curseur à gauche : vers {A.c.name} · à droite : vers {B.c.name}.
        </span>
        <button className="btn" onClick={() => (setCustom({}), setAbst(30))}>
          Revenir aux reports par défaut
        </button>
      </div>
    </div>
  );
}
