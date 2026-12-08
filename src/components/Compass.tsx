import { useMemo } from 'react';
import type { Candidate } from '../types';
import { initials, photoUrl, position } from '../lib/data';

interface Props {
  candidates: Candidate[];
  withDrift: boolean;
  selected?: string | null;
  hovered?: string | null;
  onSelect?: (id: string) => void;
  onHover?: (id: string | null) => void;
  user?: { eco: number; soc: number } | null;
  /** Taille des pastilles : peut refléter les sondages. */
  sizeBy?: Record<string, number>;
  compact?: boolean;
}

const S = 640;
const PAD = 56;
const INNER = S - PAD * 2;
const x = (eco: number) => PAD + ((eco + 10) / 20) * INNER;
const y = (soc: number) => PAD + ((10 - soc) / 20) * INNER;

interface Placed {
  id: string;
  cx: number;
  cy: number;
  r: number;
  lx: number;
  ly: number;
  anchor: 'start' | 'end' | 'middle';
  w: number;
}

function placeLabels(items: { id: string; cx: number; cy: number; r: number; label: string }[]): Placed[] {
  const boxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
  // les pastilles elles-mêmes sont des obstacles
  for (const it of items) boxes.push({ x1: it.cx - it.r, y1: it.cy - it.r, x2: it.cx + it.r, y2: it.cy + it.r });
  const out: Placed[] = [];
  const sorted = [...items].sort((a, b) => a.cy - b.cy);
  for (const it of sorted) {
    const w = it.label.length * 6.6 + 4;
    const h = 14;
    const cands: { lx: number; ly: number; anchor: Placed['anchor'] }[] = [
      { lx: it.cx + it.r + 6, ly: it.cy + 4, anchor: 'start' },
      { lx: it.cx - it.r - 6, ly: it.cy + 4, anchor: 'end' },
      { lx: it.cx, ly: it.cy - it.r - 7, anchor: 'middle' },
      { lx: it.cx, ly: it.cy + it.r + 15, anchor: 'middle' },
      { lx: it.cx + it.r + 6, ly: it.cy - 10, anchor: 'start' },
      { lx: it.cx + it.r + 6, ly: it.cy + 18, anchor: 'start' },
      { lx: it.cx - it.r - 6, ly: it.cy - 10, anchor: 'end' },
      { lx: it.cx - it.r - 6, ly: it.cy + 18, anchor: 'end' },
      { lx: it.cx, ly: it.cy - it.r - 22, anchor: 'middle' },
      { lx: it.cx, ly: it.cy + it.r + 30, anchor: 'middle' },
    ];
    const boxOf = (c: (typeof cands)[number]) => {
      const x1 = c.anchor === 'start' ? c.lx : c.anchor === 'end' ? c.lx - w : c.lx - w / 2;
      return { x1, y1: c.ly - h + 3, x2: x1 + w, y2: c.ly + 3 };
    };
    const overlaps = (b: { x1: number; y1: number; x2: number; y2: number }) =>
      boxes.some((o) => b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1) || b.x1 < 2 || b.x2 > S - 2;
    let chosen = cands[0];
    let best = Infinity;
    for (const c of cands) {
      const b = boxOf(c);
      const n = boxes.filter((o) => b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1).length + (b.x1 < 2 || b.x2 > S - 2 ? 5 : 0);
      if (!overlaps(b)) {
        chosen = c;
        best = 0;
        break;
      }
      if (n < best) {
        best = n;
        chosen = c;
      }
    }
    boxes.push(boxOf(chosen));
    out.push({ id: it.id, cx: it.cx, cy: it.cy, r: it.r, w, ...chosen });
  }
  return out;
}

export default function Compass({ candidates, withDrift, selected, hovered, onSelect, onHover, user, sizeBy, compact }: Props) {
  const items = useMemo(() => {
    const max = sizeBy ? Math.max(1, ...Object.values(sizeBy)) : 1;
    const out = candidates.map((c) => {
      const p = position(c, withDrift);
      const share = sizeBy?.[c.id];
      const r = sizeBy ? 11 + (share ? Math.sqrt(share / max) * 15 : 0) : compact ? 13 : 16;
      return { c, p, base: { eco: c.eco, soc: c.soc }, cx: x(p.eco), cy: y(p.soc), r };
    });
    // Écarte légèrement les pastilles qui se superposent (positions identiques ou très proches)
    for (let iter = 0; iter < 40; iter++) {
      let moved = false;
      for (let i = 0; i < out.length; i++) {
        for (let j = i + 1; j < out.length; j++) {
          const a = out[i];
          const b = out[j];
          let dx = b.cx - a.cx;
          let dy = b.cy - a.cy;
          let d = Math.hypot(dx, dy);
          const min = a.r + b.r + 3;
          if (d >= min) continue;
          if (d < 0.01) {
            dx = 1;
            dy = 0;
            d = 1;
          }
          const push = (min - d) / 2;
          a.cx -= (dx / d) * push;
          a.cy -= (dy / d) * push;
          b.cx += (dx / d) * push;
          b.cy += (dy / d) * push;
          moved = true;
        }
      }
      if (!moved) break;
    }
    return out;
  }, [candidates, withDrift, sizeBy, compact]);

  const labels = useMemo(
    () => placeLabels(items.map((i) => ({ id: i.c.id, cx: i.cx, cy: i.cy, r: i.r, label: lastName(i.c.name) }))),
    [items],
  );
  const labelById = Object.fromEntries(labels.map((l) => [l.id, l]));
  const focus = hovered ?? selected ?? null;

  return (
    <div className="compass">
      <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label="Boussole politique : axe économique horizontal, axe sociétal vertical">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--text-3)" />
          </marker>
          <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="2" floodOpacity="0.25" />
          </filter>
        </defs>
        {/* Quadrants */}
        <rect x={PAD} y={PAD} width={INNER / 2} height={INNER / 2} fill="var(--q1)" rx="14" />
        <rect x={PAD + INNER / 2} y={PAD} width={INNER / 2} height={INNER / 2} fill="var(--q4)" rx="14" />
        <rect x={PAD} y={PAD + INNER / 2} width={INNER / 2} height={INNER / 2} fill="var(--q3)" rx="14" />
        <rect x={PAD + INNER / 2} y={PAD + INNER / 2} width={INNER / 2} height={INNER / 2} fill="var(--q2)" rx="14" />
        {/* Grille */}
        {[-5, 5].map((v) => (
          <g key={v}>
            <line x1={x(v)} x2={x(v)} y1={PAD} y2={S - PAD} stroke="var(--border)" strokeDasharray="3 5" />
            <line y1={y(v)} y2={y(v)} x1={PAD} x2={S - PAD} stroke="var(--border)" strokeDasharray="3 5" />
          </g>
        ))}
        <line x1={x(0)} x2={x(0)} y1={PAD - 6} y2={S - PAD + 6} stroke="var(--text-3)" strokeWidth="1.2" />
        <line y1={y(0)} y2={y(0)} x1={PAD - 6} x2={S - PAD + 6} stroke="var(--text-3)" strokeWidth="1.2" />
        {/* Libellés d'axes */}
        <text x={S / 2} y={PAD - 30} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text)">
          Ferme · Autorité · Conservateur
        </text>
        <text x={S / 2} y={PAD - 14} textAnchor="middle" fontSize="11" fill="var(--text-3)">
          sécurité, immigration, tradition
        </text>
        <text x={S / 2} y={S - PAD + 26} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text)">
          Progressiste · Libertés · Permissif
        </text>
        <text x={S / 2} y={S - PAD + 42} textAnchor="middle" fontSize="11" fill="var(--text-3)">
          mœurs, droits individuels, ouverture
        </text>
        <text x={PAD - 22} y={S / 2} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text)" transform={`rotate(-90 ${PAD - 22} ${S / 2})`}>
          ◀ Social · État · Redistribution
        </text>
        <text x={S - PAD + 22} y={S / 2} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text)" transform={`rotate(90 ${S - PAD + 22} ${S / 2})`}>
          Libéral · Marché · Entreprise ▶
        </text>

        {/* Flèches programme → actualisé */}
        {withDrift &&
          items.map(({ c, base, cx, cy }) => {
            if (!c.drift || (Math.abs(c.drift.eco) < 0.15 && Math.abs(c.drift.soc) < 0.15)) return null;
            const dim = focus && focus !== c.id;
            return (
              <g key={'arr' + c.id} opacity={dim ? 0.15 : 0.9}>
                <circle cx={x(base.eco)} cy={y(base.soc)} r="4" fill="none" stroke={c.color} strokeDasharray="2 2" />
                <line x1={x(base.eco)} y1={y(base.soc)} x2={cx} y2={cy} stroke="var(--text-3)" strokeWidth="1.2" strokeDasharray="3 3" markerEnd="url(#arrow)" />
              </g>
            );
          })}

        {/* Utilisateur */}
        {user && (
          <g>
            <circle cx={x(user.eco)} cy={y(user.soc)} r="22" fill="var(--accent)" opacity="0.15">
              <animate attributeName="r" values="18;26;18" dur="2.4s" repeatCount="indefinite" />
            </circle>
            <circle cx={x(user.eco)} cy={y(user.soc)} r="12" fill="var(--accent)" stroke="white" strokeWidth="3" filter="url(#shadow)" />
            <text x={x(user.eco)} y={y(user.soc) + 30} textAnchor="middle" fontSize="12" fontWeight="800" fill="var(--accent)">
              VOUS
            </text>
          </g>
        )}

        {/* Candidats */}
        {items.map(({ c, cx, cy, r }) => {
          const l = labelById[c.id];
          const dim = focus && focus !== c.id;
          const isSel = selected === c.id;
          return (
            <g
              key={c.id}
              className={'cand' + (dim ? ' dim' : '')}
              onClick={() => onSelect?.(c.id)}
              onMouseEnter={() => onHover?.(c.id)}
              onMouseLeave={() => onHover?.(null)}
              role="button"
              aria-label={c.name}
              tabIndex={0}
              onKeyDown={(e) => (e.key === 'Enter' ? onSelect?.(c.id) : undefined)}
            >
              <circle className="halo" cx={cx} cy={cy} r={r + 7} fill={c.color} opacity={isSel ? 0.35 : 0} style={{ transition: 'opacity .2s' }} />
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill={c.color}
                stroke="var(--surface)"
                strokeWidth="2.5"
                filter="url(#shadow)"
                opacity={c.status === 'incertain' ? 0.55 : 1}
              >
                <title>
                  {c.name} ({c.partyShort}){c.status !== 'déclaré' ? ` — ${c.status}` : ''}
                </title>
              </circle>
              {photoUrl(c.id) ? (
                <>
                  <clipPath id={'ph-' + c.id}>
                    <circle cx={cx} cy={cy} r={r - 2.5} />
                  </clipPath>
                  <image
                    href={photoUrl(c.id)}
                    x={cx - (r - 2.5)}
                    y={cy - (r - 2.5)}
                    width={(r - 2.5) * 2}
                    height={(r - 2.5) * 2}
                    preserveAspectRatio="xMidYMin slice"
                    clipPath={`url(#ph-${c.id})`}
                    opacity={c.status === 'incertain' ? 0.55 : 1}
                    style={{ pointerEvents: 'none' }}
                  />
                </>
              ) : (
                <text x={cx} y={cy + r * 0.32} textAnchor="middle" fontSize={r * 0.82} fontWeight="800" fill="white" style={{ pointerEvents: 'none' }}>
                  {initials(c.name)}
                </text>
              )}
              {l && (
                <text
                  x={l.lx}
                  y={l.ly}
                  textAnchor={l.anchor}
                  fontSize="12.5"
                  fontWeight="700"
                  fill="var(--text)"
                  stroke="var(--surface)"
                  strokeWidth="3.5"
                  paintOrder="stroke"
                  style={{ pointerEvents: 'none' }}
                >
                  {lastName(c.name)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function lastName(name: string) {
  const parts = name.split(' ');
  const particles = ['le', 'de', 'du', 'la', 'dupont-aignan'];
  // « Marine Le Pen », « Dominique de Villepin »
  for (let i = 1; i < parts.length; i++) {
    if (particles.includes(parts[i].toLowerCase()) && i < parts.length - 1) return parts.slice(i).join(' ');
  }
  return parts.slice(1).join(' ') || name;
}
