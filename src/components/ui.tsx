import type { Candidate, Outcome } from '../types';
import { useState } from 'react';
import { num } from '../lib/format';
import { initials, photoUrl } from '../lib/data';
import { stanceLabel } from '../lib/quiz';

/** Portrait du candidat cerclé de la couleur de son parti ; initiales si la photo manque. */
export function Avatar({ c, size = 40 }: { c: Pick<Candidate, 'name' | 'color'> & { id?: string }; size?: number }) {
  // Miniature WebP, puis photo d'origine si elle manque, puis initiales.
  const [failed, setFailed] = useState(0);
  const src = failed === 0 ? photoUrl(c.id) : failed === 1 ? photoUrl(c.id, true) : undefined;
  const ring = Math.max(2, Math.round(size / 18));
  return (
    <span
      className={'avatar' + (src ? ' photo' : '')}
      style={{ width: size, height: size, background: c.color, fontSize: size * 0.38, ...(src ? { padding: ring } : {}) }}
      aria-hidden
    >
      {src ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed((f) => f + 1)} /> : initials(c.name)}
    </span>
  );
}

const OUTCOME_CLASS: Record<Outcome, string> = {
  succès: 'succes',
  mitigé: 'mitige',
  échec: 'echec',
  débattu: 'debattu',
  'en cours': 'encours',
};

export const outcomeClass = (o: Outcome) => OUTCOME_CLASS[o];

/** Libellés explicites des verdicts : on juge toujours au regard de l'objectif affiché à l'époque. */
export const OUTCOME_INFO: Record<Outcome, { label: string; def: string; order: number }> = {
  succès: { label: 'Objectif atteint', def: "Les évaluations disponibles montrent que l'objectif affiché a été atteint, sans effet pervers majeur.", order: 0 },
  mitigé: { label: 'Résultats partiels', def: "Une partie de l'objectif a été atteinte, mais avec des effets limités, un coût élevé ou des effets secondaires notables.", order: 1 },
  échec: { label: 'Objectif non atteint', def: "L'objectif affiché n'a pas été atteint, ou la mesure a été abandonnée faute de résultats.", order: 2 },
  débattu: { label: 'Bilan contesté', def: 'Les évaluations sérieuses divergent : le verdict dépend des critères retenus et des études citées.', order: 3 },
  'en cours': { label: 'Trop tôt pour conclure', def: "Mesure récente ou en cours d'application : pas encore d'évaluation complète.", order: 4 },
};
export const OUTCOMES = (Object.keys(OUTCOME_INFO) as Outcome[]).sort((a, b) => OUTCOME_INFO[a].order - OUTCOME_INFO[b].order);

export function OutcomeBadge({ o }: { o: Outcome }) {
  return (
    <span className={'verdict ' + OUTCOME_CLASS[o]} title={OUTCOME_INFO[o].def}>
      <span className="verdict-dot" aria-hidden />
      {OUTCOME_INFO[o].label}
    </span>
  );
}

export function StancePill({ v }: { v: number | undefined }) {
  const label = stanceLabel(v);
  let bg = 'var(--surface)',
    fg = 'var(--text-3)';
  if (v !== undefined) {
    if (v >= 0.5) {
      bg = 'var(--good-soft)';
      fg = 'var(--good)';
    } else if (v <= -0.5) {
      bg = 'var(--bad-soft)';
      fg = 'var(--bad)';
    } else {
      bg = 'var(--surface)';
      fg = 'var(--text-2)';
    }
  }
  return (
    <span className="stance-pill" style={{ background: bg, color: fg }}>
      {label}
    </span>
  );
}

export function AxisMeter({ value, color, left, right }: { value: number; color: string; left: string; right: string }) {
  return (
    <div>
      <div className="axis-meter">
        <span className="mark" style={{ left: `${((value + 10) / 20) * 100}%`, background: color }} />
      </div>
      <div className="row tiny" style={{ justifyContent: 'space-between', marginTop: 6 }}>
        <span>{left}</span>
        <span>{right}</span>
      </div>
    </div>
  );
}

export function Delta({ v, suffix = ' pt' }: { v: number | undefined; suffix?: string }) {
  if (v === undefined || isNaN(v)) return <span className="delta-flat">–</span>;
  if (Math.abs(v) < 0.5) return <span className="delta-flat">= stable</span>;
  return v > 0 ? (
    <span className="delta-up">▲ +{num(v)}{suffix}</span>
  ) : (
    <span className="delta-down">▼ {num(v)}{suffix}</span>
  );
}

const BANDS = {
  eco: ['Très interventionniste', 'Interventionniste', 'Centre', 'Libéral', 'Très libéral'],
  soc: ['Très progressiste', 'Progressiste', 'Centre', 'Conservateur', 'Très conservateur'],
};
const BAND_EDGES = [-10, -7, -2, 2, 7, 10];
const pct = (v: number) => ((Math.max(-10, Math.min(10, v)) + 10) / 20) * 100;

/** Échelle graduée −10…+10 découpée en 5 zones nommées, avec la position du candidat (et éventuellement celle de son programme). */
export function AxisScale({ axis, value, color, base, compact }: { axis: 'eco' | 'soc'; value: number; color: string; base?: number; compact?: boolean }) {
  const bands = BANDS[axis];
  const idx = value <= -7 ? 0 : value <= -2 ? 1 : value < 2 ? 2 : value < 7 ? 3 : 4;
  return (
    <div className={'axis-scale' + (compact ? ' compact' : '')}>
      <div className="axis-track">
        {bands.map((b, i) => (
          <span
            key={b}
            className={'axis-band' + (i === idx ? ' on' : '')}
            style={{ left: pct(BAND_EDGES[i]) + '%', width: pct(BAND_EDGES[i + 1]) - pct(BAND_EDGES[i]) + '%', ...(i === idx ? { background: color + '22' } : {}) }}
          />
        ))}
        <span className="axis-zero" style={{ left: '50%' }} />
        {base !== undefined && Math.abs(base - value) >= 0.15 && (
          <span className="axis-ghost" style={{ left: pct(base) + '%', borderColor: color }} title={'Programme : ' + base} />
        )}
        <span className="axis-dot" style={{ left: pct(value) + '%', background: color }} />
      </div>
      {!compact && (
        <div className="axis-labels">
          {bands.map((b, i) => (
            <span key={b} className={i === idx ? 'on' : ''} style={{ left: pct((BAND_EDGES[i] + BAND_EDGES[i + 1]) / 2) + '%' }}>
              {b}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Barre divergente −2…+2 (contre ← → pour). */
export function StanceBar({ v }: { v: number | undefined }) {
  if (v === undefined) return <span className="stance-bar empty" />;
  const w = (Math.abs(v) / 2) * 50;
  return (
    <span className="stance-bar" aria-label={stanceLabel(v)}>
      <span className="mid" />
      <span className={'fill ' + (v > 0 ? 'pos' : v < 0 ? 'neg' : 'zero')} style={v >= 0 ? { left: '50%', width: w + '%' } : { right: '50%', width: w + '%' }} />
    </span>
  );
}
