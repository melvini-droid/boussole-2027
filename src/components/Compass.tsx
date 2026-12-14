import { useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react';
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
  /** Second point (profil d'un proche, comparaison de quiz). */
  friend?: { eco: number; soc: number; label: string } | null;
  /** Taille des pastilles : peut refléter les sondages. */
  sizeBy?: Record<string, number>;
  compact?: boolean;
}

const S = 640;

/**
 * Le dessin est réduit pour tenir à l'écran : sur un téléphone, un texte de 12 px dans le dessin
 * s'afficherait à 5 px. On mesure la largeur réelle et on grossit textes et pastilles d'un facteur `u`
 * pour qu'ils gardent une taille lisible (≈ 11 px) et touchable.
 */
function useScaleUp(ref: RefObject<HTMLDivElement | null>) {
  const [u, setU] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => {
      const k = e.contentRect.width / S; // échelle d'affichage du dessin
      if (k > 0) setU(Math.round(Math.min(2.2, Math.max(1, 0.85 / k)) * 20) / 20);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return u;
}

/** Rayon d'une pastille standard une fois grossie. */
const markerR = (u: number) => 16 * Math.min(u, 1.7);

function geometry(u: number) {
  const small = u > 1.2;
  // Petit écran : la marge loge juste une pastille au bord et le libellé d'axe (grossi) au-delà.
  const pad = small ? markerR(u) + 10 + 13 * u : 56 + 20 * (u - 1);
  const inner = S - pad * 2;
  // Position des libellés d'axe : hors de portée des pastilles placées tout au bord.
  const gap = small ? markerR(u) + 6 : 0;
  return {
    pad,
    inner,
    small,
    gap,
    x: (eco: number) => pad + ((eco + 10) / 20) * inner,
    y: (soc: number) => pad + ((10 - soc) / 20) * inner,
  };
}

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

function placeLabels(items: { id: string; cx: number; cy: number; r: number; label: string }[], u: number): Placed[] {
  const boxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
  // Sur petit écran, les bandes des libellés d'axe sont des obstacles pour les noms.
  const g = geometry(u);
  if (g.small) {
    const t = g.pad - g.gap + 2;
    boxes.push({ x1: 0, y1: 0, x2: S, y2: t }, { x1: 0, y1: S - t, x2: S, y2: S }, { x1: 0, y1: 0, x2: t, y2: S }, { x1: S - t, y1: 0, x2: S, y2: S });
  }
  // les pastilles elles-mêmes sont des obstacles
  for (const it of items) boxes.push({ x1: it.cx - it.r, y1: it.cy - it.r, x2: it.cx + it.r, y2: it.cy + it.r });
  const out: Placed[] = [];
  const sorted = [...items].sort((a, b) => a.cy - b.cy);
  for (const it of sorted) {
    const w = it.label.length * 6.6 * u + 4;
    const h = 14 * u;
    const o = (v: number) => v * u;
    const cands: { lx: number; ly: number; anchor: Placed['anchor'] }[] = [
      { lx: it.cx + it.r + o(6), ly: it.cy + o(4), anchor: 'start' },
      { lx: it.cx - it.r - o(6), ly: it.cy + o(4), anchor: 'end' },
      { lx: it.cx, ly: it.cy - it.r - o(7), anchor: 'middle' },
      { lx: it.cx, ly: it.cy + it.r + o(15), anchor: 'middle' },
      { lx: it.cx + it.r + o(6), ly: it.cy - o(10), anchor: 'start' },
      { lx: it.cx + it.r + o(6), ly: it.cy + o(18), anchor: 'start' },
      { lx: it.cx - it.r - o(6), ly: it.cy - o(10), anchor: 'end' },
      { lx: it.cx - it.r - o(6), ly: it.cy + o(18), anchor: 'end' },
      { lx: it.cx, ly: it.cy - it.r - o(22), anchor: 'middle' },
      { lx: it.cx, ly: it.cy + it.r + o(30), anchor: 'middle' },
    ];
    const boxOf = (c: (typeof cands)[number]) => {
      const x1 = c.anchor === 'start' ? c.lx : c.anchor === 'end' ? c.lx - w : c.lx - w / 2;
      return { x1, y1: c.ly - h + o(3), x2: x1 + w, y2: c.ly + o(3) };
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

export default function Compass({ candidates, withDrift, selected, hovered, onSelect, onHover, user, friend, sizeBy, compact }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const u = useScaleUp(wrap);
  // Identifiants SVG propres à cette boussole : plusieurs boussoles peuvent cohabiter dans la page.
  const uid = 'cp' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { pad: PAD, inner: INNER, x, y, small, gap } = geometry(u);
  const items = useMemo(() => {
    const { x, y } = geometry(u);
    const max = sizeBy ? Math.max(1, ...Object.values(sizeBy)) : 1;
    const out = candidates.map((c) => {
      const p = position(c, withDrift);
      const share = sizeBy?.[c.id];
      const r = (sizeBy ? 11 + (share ? Math.sqrt(share / max) * 15 : 0) : compact ? 13 : 16) * Math.min(u, 1.7);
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
    // Les pastilles écartées restent dans le cadre (sinon elles mordraient sur les libellés d'axe).
    const { pad } = geometry(u);
    for (const it of out) {
      it.cx = Math.min(S - pad, Math.max(pad, it.cx));
      it.cy = Math.min(S - pad, Math.max(pad, it.cy));
    }
    return out;
  }, [candidates, withDrift, sizeBy, compact, u]);

  const labels = useMemo(
    () => placeLabels(items.map((i) => ({ id: i.c.id, cx: i.cx, cy: i.cy, r: i.r, label: lastName(i.c.name) })), u),
    [items, u],
  );
  const labelById = Object.fromEntries(labels.map((l) => [l.id, l]));
  const focus = hovered ?? selected ?? null;

  return (
    <div className="compass" ref={wrap}>
      <svg viewBox={`0 0 ${S} ${S}`} role="group" aria-label="Boussole politique : axe économique horizontal, axe sociétal vertical">
        <defs>
          <marker id={uid + "-arrow"} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--text-3)" />
          </marker>
          <filter id={uid + "-shadow"} x="-50%" y="-50%" width="200%" height="200%">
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
        {/* Sur petit écran, on garde le libellé principal (grossi) et on retire la ligne de détail. */}
        <text x={S / 2} y={small ? PAD - gap : PAD - 30} textAnchor="middle" fontSize={13 * u} fontWeight="700" fill="var(--text)">
          Ferme · Autorité · Conservateur
        </text>
        {!small && (
          <text x={S / 2} y={PAD - 14} textAnchor="middle" fontSize="11" fill="var(--text-3)">
            sécurité, immigration, tradition
          </text>
        )}
        <text x={S / 2} y={small ? S - PAD + gap + 9.5 * u : S - PAD + 26} textAnchor="middle" fontSize={13 * u} fontWeight="700" fill="var(--text)">
          Progressiste · Libertés · Permissif
        </text>
        {!small && (
          <text x={S / 2} y={S - PAD + 42} textAnchor="middle" fontSize="11" fill="var(--text-3)">
            mœurs, droits individuels, ouverture
          </text>
        )}
        <text
          x={small ? PAD - gap : PAD - 22}
          y={S / 2}
          textAnchor="middle"
          fontSize={13 * u}
          fontWeight="700"
          fill="var(--text)"
          transform={`rotate(-90 ${small ? PAD - gap : PAD - 22} ${S / 2})`}
        >
          ◀ Social · État · Redistribution
        </text>
        <text
          x={small ? S - PAD + gap : S - PAD + 22}
          y={S / 2}
          textAnchor="middle"
          fontSize={13 * u}
          fontWeight="700"
          fill="var(--text)"
          transform={`rotate(90 ${small ? S - PAD + gap : S - PAD + 22} ${S / 2})`}
        >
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
                <line x1={x(base.eco)} y1={y(base.soc)} x2={cx} y2={cy} stroke="var(--text-3)" strokeWidth="1.2" strokeDasharray="3 3" markerEnd={`url(#${uid}-arrow)`} />
              </g>
            );
          })}

        {/* Proche (comparaison de quiz) */}
        {friend && (
          <g>
            <circle cx={x(friend.eco)} cy={y(friend.soc)} r={12 * u} fill="var(--info)" stroke="white" strokeWidth={3 * u} filter={`url(#${uid}-shadow)`} />
            <text x={x(friend.eco)} y={y(friend.soc) - 20 * u} textAnchor="middle" fontSize={12 * u} fontWeight="800" fill="var(--info)">
              {friend.label.toUpperCase()}
            </text>
          </g>
        )}

        {/* Utilisateur */}
        {user && (
          <g>
            <circle className="user-pulse" cx={x(user.eco)} cy={y(user.soc)} r={22 * u} fill="var(--accent)" opacity="0.15">
              <animate attributeName="r" values={`${18 * u};${26 * u};${18 * u}`} dur="2.4s" repeatCount="indefinite" />
            </circle>
            <circle cx={x(user.eco)} cy={y(user.soc)} r={12 * u} fill="var(--accent)" stroke="white" strokeWidth={3 * u} filter={`url(#${uid}-shadow)`} />
            <text x={x(user.eco)} y={y(user.soc) + 30 * u} textAnchor="middle" fontSize={12 * u} fontWeight="800" fill="var(--accent)">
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
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect?.(c.id);
                }
              }}
            >
              <circle className="halo" cx={cx} cy={cy} r={r + 7 * u} fill={c.color} opacity={isSel ? 0.35 : 0} style={{ transition: 'opacity .2s' }} />
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill={c.color}
                stroke="var(--surface)"
                strokeWidth="2.5"
                filter={`url(#${uid}-shadow)`}
                opacity={c.status === 'incertain' ? 0.55 : 1}
              >
                <title>
                  {c.name} ({c.partyShort}){c.status !== 'déclaré' ? ` — ${c.status}` : ''}
                </title>
              </circle>
              {photoUrl(c.id) ? (
                <>
                  <clipPath id={`${uid}-ph-${c.id}`}>
                    <circle cx={cx} cy={cy} r={r - 2.5} />
                  </clipPath>
                  <image
                    href={photoUrl(c.id)}
                    x={cx - (r - 2.5)}
                    y={cy - (r - 2.5)}
                    width={(r - 2.5) * 2}
                    height={(r - 2.5) * 2}
                    preserveAspectRatio="xMidYMin slice"
                    clipPath={`url(#${uid}-ph-${c.id})`}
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
                  fontSize={12.5 * u}
                  fontWeight="700"
                  fill="var(--text)"
                  stroke="var(--surface)"
                  strokeWidth={3.5 * u}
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
