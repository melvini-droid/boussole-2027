import { useState } from 'react';
import { BUDGET_MEASURES } from '../data/budgetMeasures';
import { PUBLIC_FINANCES_2025 } from '../data/france-stats';
import { num } from '../lib/format';
import { hrefFor } from '../lib/route';

const BASE = PUBLIC_FINANCES_2025.deficit / 1e9;
const GDP = BASE / (PUBLIC_FINANCES_2025.deficitPctGdp / 100);
const TARGET = GDP * 0.03;

const md = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${num(Math.abs(v), Math.abs(v) % 1 ? 1 : 0)} Md€`;
const range = (lo: number, hi: number) => (lo === hi ? md(lo) : `${md(lo)} à ${md(hi)}`);

/** Effet cumulé des mesures cochées sur le déficit public (fourchette basse / haute), sur la base de 2025. */
export function simulate(keys: string[]) {
  const picked = BUDGET_MEASURES.filter((m) => keys.includes(m.key));
  const lo = picked.reduce((s, m) => s + m.low, 0);
  const hi = picked.reduce((s, m) => s + m.high, 0);
  return { lo, hi, deficitLo: BASE + lo, deficitHi: BASE + hi };
}

/**
 * Simulateur de budget : cocher des mesures de tous bords et voir l'ordre de grandeur de leur effet sur le déficit.
 * Les chiffrages viennent des dossiers des idées (sources citées) ; ce sont des effets statiques, à lire avec prudence.
 */
export default function BudgetSimulator() {
  const [on, setOn] = useState<string[]>([]);
  const toggle = (key: string, group?: string) =>
    setOn((cur) =>
      cur.includes(key)
        ? cur.filter((k) => k !== key)
        : [...cur.filter((k) => !group || BUDGET_MEASURES.find((m) => m.key === k)?.group !== group), key],
    );
  const r = simulate(on);
  const pctLo = (r.deficitLo / GDP) * 100;
  const pctHi = (r.deficitHi / GDP) * 100;
  const scale = Math.max(BASE * 1.8, r.deficitHi * 1.1);
  const w = (v: number) => `${Math.max(0, Math.min(100, (v / scale) * 100))}%`;

  return (
    <section className="card budget-sim">
      <div className="section-title">Simulateur : et si on appliquait ces mesures ?</div>
      <p className="small muted" style={{ marginTop: 0 }}>
        Cochez des mesures de la campagne, de tous bords : leur effet annuel sur le déficit public s’ajoute à celui de 2025 ({md(BASE).slice(1)}, soit{' '}
        {num(PUBLIC_FINANCES_2025.deficitPctGdp)} % du PIB). Les fourchettes sont celles des chiffrages publiés, cités dans chaque dossier.
      </p>
      <ul className="budget-list">
        {BUDGET_MEASURES.map((m) => (
          <li key={m.key}>
            <label className="budget-item">
              <input type="checkbox" checked={on.includes(m.key)} onChange={() => toggle(m.key, m.group)} />
              <span>
                <b>{m.label}</b>{' '}
                <span className={'budget-amt ' + (m.high > 0 ? 'cost' : 'gain')}>{range(m.low, m.high)} / an</span>
                <span className="tiny muted" style={{ display: 'block' }}>
                  {m.source}
                  {m.note ? ` · ${m.note}` : ''} ·{' '}
                  <a href={hrefFor('idees', m.issue)}>
                    dossier
                  </a>
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>

      <div className="budget-result" role="status" aria-live="polite">
        <div className="budget-bars" aria-hidden="true">
          <div className="budget-bar">
            <span className="tiny">2025</span>
            <span className="bb-track">
              <span className="bb-fill base" style={{ width: w(BASE) }} />
              <span className="bb-target" style={{ left: w(TARGET) }} title="Seuil européen de 3 % du PIB" />
            </span>
          </div>
          <div className="budget-bar">
            <span className="tiny">Avec vos mesures</span>
            <span className="bb-track">
              <span className="bb-fill sim" style={{ width: w(r.deficitHi) }} />
              <span className="bb-fill sim-lo" style={{ width: w(r.deficitLo) }} />
              <span className="bb-target" style={{ left: w(TARGET) }} />
            </span>
          </div>
        </div>
        {on.length === 0 ? (
          <p className="small" style={{ margin: '8px 0 0' }}>
            Aucune mesure cochée. Pour revenir sous 3 % du PIB, il faudrait réduire le déficit d’environ {md(BASE - TARGET).slice(1)} par an.
          </p>
        ) : (
          <p className="small" style={{ margin: '8px 0 0' }}>
            Effet de vos mesures : <b>{range(r.lo, r.hi)}</b> par an. Déficit obtenu : <b>{num(Math.min(r.deficitLo, r.deficitHi), 0)} à {num(Math.max(r.deficitLo, r.deficitHi), 0)} Md€</b>, soit{' '}
            <b>
              {num(Math.min(pctLo, pctHi))} à {num(Math.max(pctLo, pctHi))} % du PIB
            </b>{' '}
            (seuil européen : 3 %).
          </p>
        )}
      </div>
      <p className="tiny" style={{ marginBottom: 0 }}>
        Ordres de grandeur, pas une prévision : les effets indirects (croissance, emploi, départs de contribuables, délais de mise en
        œuvre) ne sont pas pris en compte, et les mesures sont simplement additionnées. Aucun organisme indépendant n’a encore chiffré
        les programmes complets de 2027. Le trait vertical marque le seuil de 3 % du PIB.
      </p>
    </section>
  );
}
