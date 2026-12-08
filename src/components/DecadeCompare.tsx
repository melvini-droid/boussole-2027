import { useState } from 'react';
import type { HistorySeries } from '../data/france-history';

const nf = (v: number, d = 0) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Écart entre deux valeurs : en points pour un pourcentage, en multiplicateur ou en % sinon. */
function change(from: number, to: number, s: HistorySeries): string {
  if (s.kind === 'pct' || s.kind === 'diff') {
    const d = to - from;
    if (Math.abs(d) < 0.05) return 'identique';
    const u = s.kind === 'pct' ? ' pt' + (Math.abs(d) >= 2 ? 's' : '') : ' ' + (s.diffUnit ?? '');
    return (d > 0 ? '+' : '−') + nf(Math.abs(d), 1) + u;
  }
  if (from === 0) return '–';
  const r = to / from;
  if (r >= 2) return '×' + nf(r, r >= 10 ? 0 : 1);
  if (r <= 0.5) return '÷' + nf(1 / r, 1 / r >= 10 ? 0 : 1);
  const p = (r - 1) * 100;
  if (Math.abs(p) < 0.5) return 'identique';
  return (p > 0 ? '+' : '−') + nf(Math.abs(p)) + ' %';
}

const decade = (y: number) => {
  const dec = Math.floor(y / 10) * 10;
  return 'années ' + (dec < 2000 ? String(dec).slice(2) : String(dec));
};

/**
 * « Comparer dans le temps » : une série par indicateur, une barre par décennie, la dernière valeur connue en surbrillance.
 * On choisit l'indicateur, puis l'année de référence : chaque ligne indique l'écart avec aujourd'hui.
 */
export default function DecadeCompare({ series, intro }: { series: HistorySeries[]; intro?: string }) {
  const [key, setKey] = useState(series[0]?.key);
  const s = series.find((x) => x.key === key) ?? series[0];
  const known = s.points.filter((p) => p.value !== null) as { year: number; value: number; note?: string; label?: string }[];
  const [refYear, setRefYear] = useState<number | null>(null);
  if (!s || known.length < 2) return null;

  const now = known[known.length - 1];
  const past = known.slice(0, -1);
  const ref = past.find((p) => p.year === refYear) ?? past[0];
  const max = Math.max(...known.map((p) => Math.abs(p.value)));
  const d = s.digits ?? 0;
  const fmt = (v: number) => (s.signed && v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) + (s.kind === 'pct' ? ' %' : '');
  const up = now.value > ref.value;

  return (
    <div className="card decade-card">
      <div className="section-title">Comparer dans le temps</div>
      {intro && <p className="small muted" style={{ marginTop: 0 }}>{intro}</p>}

      <div className="decade-pick" role="tablist" aria-label="Indicateur à comparer">
        {series.map((x) => (
          <button
            key={x.key}
            role="tab"
            aria-selected={x.key === s.key}
            className={'chip' + (x.key === s.key ? ' on' : '')}
            onClick={() => {
              setKey(x.key);
              setRefYear(null);
            }}
          >
            {x.label}
          </button>
        ))}
      </div>

      <p className="decade-headline">
        <b>{s.label}</b> : {fmt(now.value)} {s.unitShort ?? s.unit} en {now.label ?? now.year}, contre {fmt(ref.value)} en {ref.label ?? ref.year}{' '}
        <span className={'decade-delta ' + (s.higherIsWorse === undefined ? '' : up === s.higherIsWorse ? 'worse' : 'better')}>
          ({change(ref.value, now.value, s)})
        </span>
      </p>

      <div className="decade-rows">
        {known.map((p) => {
          const isNow = p === now;
          const isRef = p === ref;
          return (
            <button
              key={p.year}
              className={'decade-row' + (isNow ? ' now' : '') + (isRef ? ' ref' : '')}
              onClick={() => !isNow && setRefYear(p.year)}
              disabled={isNow}
              title={isNow ? 'Dernier chiffre connu' : `Comparer le dernier chiffre avec ${p.label ?? p.year}`}
            >
              <span className="decade-year">
                <b>{p.label ?? p.year}</b>
                <span className="tiny">{isNow ? 'dernier chiffre' : decade(p.year)}</span>
              </span>
              <span className="decade-track">
                <span className={'decade-fill' + (p.value < 0 ? ' neg' : '')} style={{ width: Math.max(1.5, (Math.abs(p.value) / max) * 100) + '%' }} />
              </span>
              <span className="decade-val">{fmt(p.value)}</span>
              <span className="decade-vs tiny">{isNow ? '' : 'depuis : ' + change(p.value, now.value, s)}</span>
            </button>
          );
        })}
      </div>
      <div className="tiny" style={{ marginTop: 8 }}>
        Unité : {s.unit}. Touchez une année pour la comparer avec le dernier chiffre connu.
        {s.points.some((p) => p.value === null) && ' Les années sans chiffre fiable ne sont pas affichées.'}
      </div>

      {(s.caveat || known.some((p) => p.note)) && (
        <div className="notice decade-caveat small">
          {s.caveat && <p style={{ margin: 0 }}>{s.caveat}</p>}
          {known
            .filter((p) => p.note)
            .map((p) => (
              <p key={p.year} style={{ margin: '6px 0 0' }}>
                <b>{p.label ?? p.year} :</b> {p.note}
              </p>
            ))}
        </div>
      )}
      <div className="stat-sources tiny">
        Sources :{' '}
        {s.sources.map((src, i) => (
          <span key={src.url}>
            {i > 0 && ' · '}
            <a href={src.url} target="_blank" rel="noreferrer">
              {src.label}
            </a>
          </span>
        ))}
      </div>
    </div>
  );
}
