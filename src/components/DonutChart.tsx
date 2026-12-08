import { useState } from 'react';
import type { Slice } from '../data/france-stats';

const TAU = Math.PI * 2;

function arc(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  // angles en radians, 0 = midi, sens horaire
  const p = (r: number, a: number) => [cx + r * Math.sin(a), cy - r * Math.cos(a)].map((v) => v.toFixed(2)).join(' ');
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M ${p(r1, a0)} A ${r1} ${r1} 0 ${large} 1 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
}

const fmt = (v: number) => v.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Camembert (anneau) accessible : survol / focus d'une part ou d'une ligne de légende = mise en évidence. */
export default function DonutChart({
  slices,
  total,
  centerLabel,
  onSelect,
  selected,
}: {
  slices: Slice[];
  total: number;
  centerLabel: string;
  onSelect?: (key: string | null) => void;
  selected?: string | null;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const active = hover ?? selected ?? null;
  const sum = slices.reduce((s, x) => s + x.value, 0);
  const size = 300;
  const c = size / 2;
  const gap = 0.006;
  let a = 0;
  const arcs = slices.map((s) => {
    const a0 = a;
    const a1 = a + (s.value / sum) * TAU;
    a = a1;
    return { s, a0: a0 + gap, a1: Math.max(a0 + gap, a1 - gap) };
  });
  const cur = slices.find((s) => s.key === active);
  const pct = (v: number) => (v / total) * 100;

  return (
    <div className="donut-wrap">
      <svg viewBox={`0 0 ${size} ${size}`} className="donut" role="img" aria-label={centerLabel}>
        {arcs.map(({ s, a0, a1 }) => {
          const on = active === s.key;
          return (
            <path
              key={s.key}
              d={arc(c, c, on ? 84 : 88, on ? 146 : 140, a0, a1)}
              fill={s.color}
              opacity={active && !on ? 0.35 : 1}
              onMouseEnter={() => setHover(s.key)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSelect?.(selected === s.key ? null : s.key)}
              style={{ cursor: 'pointer', transition: 'opacity .15s' }}
            >
              <title>
                {s.label} : {fmt(s.value)} Md€ ({fmt(pct(s.value))} %)
              </title>
            </path>
          );
        })}
        <text x={c} y={c - 14} textAnchor="middle" className="donut-c1">
          {cur ? fmt(cur.value) + ' Md€' : fmt(total) + ' Md€'}
        </text>
        <text x={c} y={c + 8} textAnchor="middle" className="donut-c2">
          {cur ? fmt(pct(cur.value)) + ' %' : centerLabel}
        </text>
        <text x={c} y={c + 28} textAnchor="middle" className="donut-c3">
          {cur ? `soit ${Math.round(pct(cur.value))} € sur 100 €` : 'par an'}
        </text>
      </svg>
      <ul className="donut-legend">
        {slices.map((s) => {
          const on = active === s.key;
          return (
            <li key={s.key}>
              <button
                className={'legend-row' + (on ? ' on' : '') + (active && !on ? ' dim' : '')}
                onMouseEnter={() => setHover(s.key)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(s.key)}
                onBlur={() => setHover(null)}
                onClick={() => onSelect?.(selected === s.key ? null : s.key)}
                aria-pressed={selected === s.key}
              >
                <span className="sw" style={{ background: s.color }} aria-hidden />
                <span className="lbl">{s.label}</span>
                <span className="val">{fmt(s.value)} Md€</span>
                <span className="pct">{Math.round(pct(s.value))} %</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
