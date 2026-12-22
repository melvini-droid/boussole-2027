import { changes as allChanges, since } from '../data/history.json';
import { AXES, position } from '../lib/data';
import { formatDate, num } from '../lib/format';
import type { Candidate } from '../types';

type Change = { date: string; id: string; kind: 'eco' | 'soc' | 'issue'; from: number; to: number };
const CHANGES = allChanges as Change[];
const DAY = 86400000;
const t = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00Z').getTime();

/** Valeurs successives d'un axe, du début du suivi à aujourd'hui (paliers : la position ne change qu'aux dates notées). */
export function axisSeries(id: string, kind: 'eco' | 'soc', current: number, start = since, now = Date.now()) {
  const list = CHANGES.filter((c) => c.id === id && c.kind === kind).sort((a, b) => a.date.localeCompare(b.date));
  const pts: { t: number; v: number }[] = [{ t: t(start), v: list[0]?.from ?? current }];
  for (const c of list) pts.push({ t: t(c.date), v: c.to });
  pts.push({ t: Math.max(now, pts[pts.length - 1].t), v: list.length ? list[list.length - 1].to : current });
  return pts;
}

/**
 * Frise de la position d'un candidat sur les deux axes depuis le début du suivi automatique des déclarations
 * (history.json). Chaque marche correspond à un changement noté dans « Ce qui a bougé ».
 */
export default function PositionTimeline({ c }: { c: Candidate }) {
  const now = Date.now();
  const cur = position(c, true);
  const W = 600;
  const H = 70;
  const t0 = t(since);
  const span = Math.max(DAY, now - t0);
  const x = (v: number) => ((v - t0) / span) * W;
  const rows = (['eco', 'soc'] as const).map((k) => {
    const pts = axisSeries(c.id, k, cur[k], since, now);
    const vals = pts.map((p) => p.v);
    const lo = Math.min(...vals) - 0.5;
    const hi = Math.max(...vals) + 0.5;
    const y = (v: number) => H - 8 - ((v - lo) / (hi - lo)) * (H - 16);
    let d = `M${x(pts[0].t).toFixed(1)},${y(pts[0].v).toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) d += `H${x(pts[i].t).toFixed(1)}V${y(pts[i].v).toFixed(1)}`;
    const first = pts[0].v;
    const last = pts[pts.length - 1].v;
    const moves = pts.length - 2;
    return { k, d, first, last, moves };
  });
  return (
    <div className="timeline-axes">
      {rows.map((r) => {
        const axis = AXES[r.k];
        const delta = r.last - r.first;
        return (
          <figure key={r.k} className="timeline-axis">
            <figcaption className="small">
              <b>{axis.name}</b>{' '}
              <span className="muted">
                {r.moves === 0
                  ? `stable depuis le ${formatDate(since)} (${num(r.last)})`
                  : `${num(r.first)} → ${num(r.last)} : ${Math.abs(delta) < 0.05 ? 'revenu au point de départ' : `vers ${(delta > 0 ? axis.right : axis.left).toLowerCase()}`}, ${r.moves} changement${r.moves > 1 ? 's' : ''}`}
              </span>
            </figcaption>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${axis.name} : position de ${num(r.first)} à ${num(r.last)} depuis le ${formatDate(since)}`}>
              <path d={r.d} fill="none" stroke={c.color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="row tiny muted" style={{ justifyContent: 'space-between' }}>
              <span>{formatDate(since)}</span>
              <span>aujourd’hui</span>
            </div>
          </figure>
        );
      })}
    </div>
  );
}
