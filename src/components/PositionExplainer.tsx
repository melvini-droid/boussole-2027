import { AXES, ecoLabel, fmtScore, socLabel } from '../lib/data';
import { ISSUES } from '../data/issues';
import { stanceLabel } from '../lib/quiz';
import { AxisScale } from './ui';
import type { Candidate } from '../types';
import type { Nav } from '../lib/route';

type Axis = 'eco' | 'soc';

/** Les mesures (ou, à défaut, les positions sur les grands sujets) qui tirent le candidat d'un côté ou de l'autre de l'axe. */
export function axisDrivers(c: Candidate, axis: Axis) {
  const measures = c.proposals
    .filter((p) => (p[axis] ?? 0) !== 0)
    .map((p) => ({ kind: 'measure' as const, weight: p[axis] as number, title: p.text, why: p.why, issue: p.issue, flagship: !!p.flagship }))
    .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight) || Number(b.flagship) - Number(a.flagship));
  if (measures.length >= 2) return measures;
  // Données non annotées : on reconstitue à partir des positions sur les sujets du quiz.
  return ISSUES.filter((is) => is[axis] !== 0 && c.issues[is.key] !== undefined && c.issues[is.key] !== 0)
    .map((is) => ({
      kind: 'issue' as const,
      weight: Math.max(-2, Math.min(2, c.issues[is.key] * is[axis])),
      title: is.title,
      why: `${stanceLabel(c.issues[is.key])}.`,
      issue: is.key,
      flagship: false,
    }))
    .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));
}

export function DirectionTag({ axis, weight }: { axis: Axis; weight: number }) {
  const side = weight > 0 ? AXES[axis].right : AXES[axis].left;
  const n = Math.min(2, Math.round(Math.abs(weight)));
  return (
    <span className={'dir-tag ' + (weight > 0 ? 'right' : 'left')} title={`Tire vers « ${side} »`}>
      {weight < 0 && '◀ '}
      {side}
      {n >= 2 ? ' ++' : ''}
      {weight > 0 && ' ▶'}
    </span>
  );
}

export default function PositionExplainer({
  c,
  axis,
  value,
  base,
  nav,
  limit = 6,
}: {
  c: Candidate;
  axis: Axis;
  value: number;
  base?: number;
  nav?: Nav;
  limit?: number;
}) {
  const def = AXES[axis];
  const label = axis === 'eco' ? ecoLabel(value) : socLabel(value);
  const drivers = axisDrivers(c, axis);
  const toRight = drivers.filter((d) => d.weight > 0).slice(0, limit);
  const toLeft = drivers.filter((d) => d.weight < 0).slice(0, limit);
  const why = axis === 'eco' ? c.ecoWhy : c.socWhy;
  // On présente d'abord le côté dominant.
  const groups = value >= 0 ? [toRight, toLeft] : [toLeft, toRight];

  return (
    <div className="explainer">
      <div className="explainer-head">
        <div>
          <div className="section-title" style={{ marginBottom: 2 }}>
            {def.name} · {def.question}
          </div>
          <div className="explainer-label">
            {label} <span className="explainer-score">{fmtScore(value)}</span>
          </div>
        </div>
      </div>
      <AxisScale axis={axis} value={value} base={base} color={c.color} />
      <p className="explainer-why">{why}</p>
      {drivers.length > 0 && (
        <div className="drivers">
          {groups.map((g, gi) =>
            g.length === 0 ? null : (
              <div key={gi} className="driver-group">
                <div className="driver-group-title">
                  {gi === 0 ? 'Ce qui fonde ce placement' : 'Ce qui nuance ce placement'} —{' '}
                  <span className="muted">tire vers « {g[0].weight > 0 ? def.right : def.left} »</span>
                </div>
                {g.map((d, i) => (
                  <div key={i} className="driver">
                    <span className={'driver-mark ' + (d.weight > 0 ? 'right' : 'left')} aria-hidden>
                      {Math.abs(d.weight) >= 2 ? '●●' : '●'}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="driver-title">
                        {d.flagship && <span className="flag">Mesure phare</span>}
                        {d.title}
                      </div>
                      {d.why && <div className="driver-why">{d.why}</div>}
                      {d.issue && nav && (
                        <a
                          className="tiny"
                          href={'#/idees/' + d.issue}
                          onClick={(e) => {
                            e.preventDefault();
                            nav('idees', d.issue);
                          }}
                        >
                          Comprendre cette idée et ses précédents →
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ),
          )}
        </div>
      )}
      <details className="axis-def">
        <summary>Que signifient « {def.left} » et « {def.right} » ?</summary>
        <p>
          <b>{def.left} :</b> {def.leftDef}
        </p>
        <p>
          <b>{def.right} :</b> {def.rightDef}
        </p>
      </details>
    </div>
  );
}
