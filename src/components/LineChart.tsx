import { useEffect, useMemo, useRef, useState } from 'react';
import type { TrendPoint } from '../lib/data';
import { formatDate, valueAt } from '../lib/data';

export interface Series {
  key: string;
  label: string;
  color: string;
  trend: TrendPoint[];
  raw: { t: number; v: number; institute: string }[];
}

interface Props {
  series: Series[];
  height?: number;
  highlight?: string | null;
  onHighlight?: (key: string | null) => void;
  showRaw?: boolean;
}

const M = { top: 16, right: 110, bottom: 30, left: 36 };

export default function LineChart({ series, height = 380, highlight, onHighlight, showRaw = true }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  const [hoverT, setHoverT] = useState<number | null>(null);
  const [hoverX, setHoverX] = useState(0);

  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver((e) => setWidth(Math.max(320, e[0].contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  const narrow = width < 560;
  const right = narrow ? 12 : M.right;
  const { t0, t1, vmax } = useMemo(() => {
    let t0 = Infinity,
      t1 = -Infinity,
      vmax = 10;
    for (const s of series) {
      for (const p of [...s.raw, ...s.trend]) {
        t0 = Math.min(t0, p.t);
        t1 = Math.max(t1, p.t);
        vmax = Math.max(vmax, p.v);
      }
    }
    return { t0, t1, vmax: Math.ceil((vmax + 3) / 5) * 5 };
  }, [series]);

  if (!isFinite(t0)) return <div className="notice">Aucun sondage disponible.</div>;

  const W = width;
  const H = height;
  const px = (t: number) => M.left + ((t - t0) / (t1 - t0 || 1)) * (W - M.left - right);
  const py = (v: number) => M.top + (1 - v / vmax) * (H - M.top - M.bottom);

  const yTicks: number[] = [];
  for (let v = 0; v <= vmax; v += vmax > 30 ? 10 : 5) yTicks.push(v);

  // graduations mensuelles / trimestrielles
  const xTicks: number[] = [];
  const spanMonths = (t1 - t0) / (30 * 86400000);
  const stepM = spanMonths > 18 ? 3 : spanMonths > 8 ? 2 : 1;
  const d = new Date(t0);
  d.setDate(1);
  d.setMonth(d.getMonth() + 1);
  while (d.getTime() <= t1) {
    if (d.getMonth() % stepM === 0) xTicks.push(d.getTime());
    d.setMonth(d.getMonth() + 1);
  }

  const path = (trend: TrendPoint[]) =>
    trend.map((p, i) => `${i ? 'L' : 'M'}${px(p.t).toFixed(1)},${py(p.v).toFixed(1)}`).join(' ');

  // étiquettes de fin de courbe, sans chevauchement
  const ends = series
    .filter((s) => s.trend.length)
    .map((s) => ({ s, y: py(s.trend[s.trend.length - 1].v), v: s.trend[s.trend.length - 1].v }))
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;

  const onMove = (e: React.MouseEvent<SVGSVGElement> | React.TouchEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const xPix = ((clientX - rect.left) / rect.width) * W;
    const t = t0 + ((xPix - M.left) / (W - M.left - right)) * (t1 - t0);
    if (t < t0 || t > t1) return setHoverT(null);
    setHoverT(t);
    setHoverX((clientX - rect.left));
  };

  const tooltipRows =
    hoverT !== null
      ? series
          .map((s) => ({ s, v: valueAt(s.trend, hoverT) }))
          .filter((r) => r.v !== undefined)
          .sort((a, b) => (b.v as number) - (a.v as number))
      : [];

  return (
    <div className="chart" ref={ref} style={{ position: 'relative' }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        height={H}
        onMouseMove={onMove}
        onMouseLeave={() => setHoverT(null)}
        onTouchMove={onMove}
        onTouchEnd={() => setHoverT(null)}
      >
        {yTicks.map((v) => (
          <g key={v}>
            <line className="gridline" x1={M.left} x2={W - right} y1={py(v)} y2={py(v)} />
            <text className="axis-text" x={M.left - 8} y={py(v) + 4} textAnchor="end">
              {v}%
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <text key={t} className="axis-text" x={px(t)} y={H - 8} textAnchor="middle">
            {new Date(t).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' })}
          </text>
        ))}
        {showRaw &&
          series.map((s) =>
            s.raw.map((p, i) => (
              <circle
                key={s.key + i}
                cx={px(p.t)}
                cy={py(p.v)}
                r={2.6}
                fill={s.color}
                opacity={highlight ? (highlight === s.key ? 0.55 : 0.05) : 0.28}
              />
            )),
          )}
        {series.map((s) => (
          <path
            key={s.key}
            d={path(s.trend)}
            fill="none"
            stroke={s.color}
            strokeWidth={highlight === s.key ? 4 : 2.6}
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity={highlight && highlight !== s.key ? 0.15 : 1}
            style={{ transition: 'opacity .2s' }}
            onMouseEnter={() => onHighlight?.(s.key)}
            onMouseLeave={() => onHighlight?.(null)}
          />
        ))}
        {!narrow &&
          ends.map(({ s, y, v }) => (
            <text
              key={s.key}
              x={W - right + 8}
              y={y + 4}
              fontSize="12"
              fontWeight="700"
              fill={s.color}
              opacity={highlight && highlight !== s.key ? 0.25 : 1}
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => onHighlight?.(s.key)}
              onMouseLeave={() => onHighlight?.(null)}
            >
              {v.toFixed(0)}% {shortName(s.label)}
            </text>
          ))}
        {hoverT !== null && (
          <g>
            <line x1={px(hoverT)} x2={px(hoverT)} y1={M.top} y2={H - M.bottom} stroke="var(--text-3)" strokeDasharray="3 3" />
            {tooltipRows.map(({ s, v }) => (
              <circle key={s.key} cx={px(hoverT)} cy={py(v as number)} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />
            ))}
          </g>
        )}
      </svg>
      {hoverT !== null && tooltipRows.length > 0 && (
        <div
          className="tooltip"
          style={{
            left: Math.min(Math.max(0, hoverX + 14), (ref.current?.clientWidth ?? 400) - 210),
            top: 10,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 6 }}>{formatDate(new Date(hoverT).toISOString())}</div>
          {tooltipRows.map(({ s, v }) => (
            <div key={s.key} className="row" style={{ justifyContent: 'space-between', gap: 14 }}>
              <span className="row" style={{ gap: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: 4, background: s.color, display: 'inline-block' }} />
                {s.label}
              </span>
              <b>{(v as number).toFixed(1)} %</b>
            </div>
          ))}
          <div className="tiny" style={{ marginTop: 6 }}>Moyenne lissée des sondages</div>
        </div>
      )}
    </div>
  );
}

function shortName(n: string) {
  const p = n.split(' ');
  return p.length > 1 ? p.slice(1).join(' ') : n;
}
