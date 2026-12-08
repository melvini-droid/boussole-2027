import type { Candidate, Outcome } from '../types';
import { initials } from '../lib/data';
import { stanceLabel } from '../lib/quiz';

export function Avatar({ c, size = 40 }: { c: Pick<Candidate, 'name' | 'color'>; size?: number }) {
  return (
    <span className="avatar" style={{ width: size, height: size, background: c.color, fontSize: size * 0.38 }} aria-hidden>
      {initials(c.name)}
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
const OUTCOME_ICON: Record<Outcome, string> = {
  succès: '✓',
  mitigé: '≈',
  échec: '✗',
  débattu: '⇄',
  'en cours': '…',
};

export function OutcomeBadge({ o }: { o: Outcome }) {
  return (
    <span className={'badge ' + OUTCOME_CLASS[o]}>
      {OUTCOME_ICON[o]} {o}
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
    <span className="delta-up">▲ +{v.toFixed(1)}{suffix}</span>
  ) : (
    <span className="delta-down">▼ {v.toFixed(1)}{suffix}</span>
  );
}
