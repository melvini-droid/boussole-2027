import { useMemo, useState } from 'react';
import LineChart from '../components/LineChart';
import ElectionResults from '../components/ElectionResults';
import { Delta } from '../components/ui';
import { candidateByName, colorFor, textOn, DAY_MS, formatDate, pct, toTime } from '../lib/data';
import { POLLS } from '../lib/pollsData';
import { computePollStats, instituteName, institutes } from '../lib/polls';
import { QualifyChances, RunoffSimulator } from '../components/Runoff';
import PastPolls from '../components/PastPolls';
import type { Nav } from '../lib/route';
import { useTitle } from '../lib/useTitle';

const PERIODS = [
  { key: '3m', label: '3 mois', days: 92 },
  { key: '6m', label: '6 mois', days: 183 },
  { key: '12m', label: '1 an', days: 366 },
  { key: 'all', label: 'Tout', days: 0 },
];

export default function PollsPage({ nav }: { nav: Nav }) {
  useTitle('Sondages');
  const [period, setPeriod] = useState('12m');
  const [institute, setInstitute] = useState('');
  // par défaut : on n'affiche que les candidats suivis ; les autres personnalités testées sont activables
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const isShown = (s: { name: string; id?: string }) => !!s.id && (shown[s.name] ?? true);
  const [highlight, setHighlight] = useState<string | null>(null);

  const lastT = useMemo(() => Math.max(...POLLS.firstRound.map((p) => toTime(p.fieldEnd))), []);
  const days = PERIODS.find((p) => p.key === period)!.days;
  // on calcule la tendance sur toutes les données puis on coupe à l'affichage, pour que le lissage soit correct en bord de fenêtre
  const statsAll = useMemo(() => computePollStats({ institute: institute || undefined }), [institute]);
  // Simulations : toujours sur l'ensemble des instituts, quel que soit le filtre du graphique.
  const statsEvery = useMemo(() => computePollStats(), []);
  const since = days ? lastT - days * DAY_MS : 0;
  const stats = statsAll.map((s) => ({
    ...s,
    series: {
      ...s.series,
      trend: s.series.trend.filter((p) => p.t >= since),
      raw: s.series.raw.filter((p) => p.t >= since),
    },
  }));
  const visible = stats.filter((s) => isShown(s) && s.series.trend.length > 0);
  const tracked = stats.filter((s) => s.id);

  // un sondage = une ligne (moyenne de ses hypothèses)
  const latestPolls = useMemo(() => {
    const g: Record<string, { institute: string; fieldEnd: string; n: number; vals: Record<string, number[]> }> = {};
    for (const p of POLLS.firstRound) {
      const k = p.institute + '|' + p.fieldEnd;
      const e = (g[k] ??= { institute: p.institute, fieldEnd: p.fieldEnd, n: 0, vals: {} });
      e.n++;
      for (const [name, v] of Object.entries(p.results)) (e.vals[name] ??= []).push(v);
    }
    return Object.values(g)
      .sort((a, b) => b.fieldEnd.localeCompare(a.fieldEnd))
      .slice(0, 12)
      .map((e) => ({
        ...e,
        results: Object.fromEntries(
          Object.entries(e.vals).map(([n, vs]) => [n, Math.round((vs.reduce((a, b) => a + b, 0) / vs.length) * 10) / 10]),
        ) as Record<string, number>,
      }));
  }, []);
  const tableNames = tracked.slice(0, 9).map((s) => s.name);

  const secondRound = useMemo(() => {
    const byMatch: Record<string, typeof POLLS.secondRound> = {};
    for (const p of POLLS.secondRound) {
      // uniquement les duels entre candidats déclarés
      if (!p.matchup.every((n) => candidateByName(n))) continue;
      const k = [...p.matchup].sort().join(' vs ');
      (byMatch[k] ??= []).push(p);
    }
    return Object.entries(byMatch)
      .map(([k, list]) => {
        list.sort((a, b) => b.fieldEnd.localeCompare(a.fieldEnd));
        const recent = list.slice(0, 4);
        const [a, b] = list[0].matchup;
        const avg = (n: string) => recent.reduce((s, p) => s + (p.results[n] ?? 0), 0) / recent.length;
        return { k, a, b, va: avg(a), vb: avg(b), n: list.length, last: list[0].fieldEnd };
      })
      .sort((x, y) => y.n - x.n || y.last.localeCompare(x.last))
      .slice(0, 8);
  }, []);

  return (
    <>
      <h1 className="page-title">Sondages</h1>
      <ElectionResults />
      <p className="page-sub">
        Moyenne lissée de tous les sondages d'intentions de vote au 1ᵉʳ tour publiés, avec leur dynamique. Chaque point est un
        sondage ; la courbe est la tendance. Un sondage est une photographie de l'opinion à un instant donné, pas une prédiction
        (marge d'erreur de ± 2 à 3 points).
      </p>

      <div className="kpi-grid poll-kpis">
        {tracked.slice(0, 6).map((s) => (
          <button
            key={s.name}
            className="kpi"
            style={{ textAlign: 'left' }}
            onClick={() => (s.id ? nav('candidats', s.id) : undefined)}
          >
            <span className="small row" style={{ fontWeight: 600, gap: 8 }}>
              <span aria-hidden style={{ width: 10, height: 10, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
              {s.name}
            </span>
            <span className="value">{pct(s.latest)}</span>
            <span className="small">
              <Delta v={s.delta30} /> <span className="tiny">1 mois</span>
            </span>
          </button>
        ))}
      </div>

      <div className="spacer" />
      <div className="card">
        <div className="row wrap" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <div className="segmented">
            {PERIODS.map((p) => (
              <button key={p.key} className={period === p.key ? 'on' : ''} onClick={() => setPeriod(p.key)}>
                {p.label}
              </button>
            ))}
          </div>
          <select className="search" style={{ maxWidth: 220 }} aria-label="Institut de sondage" value={institute} onChange={(e) => setInstitute(e.target.value)}>
            <option value="">Tous les instituts</option>
            {institutes().map((i) => (
              <option key={i.name} value={i.name}>
                {i.name} ({i.count} sondage{i.count > 1 ? 's' : ''})
              </option>
            ))}
          </select>
        </div>
        <LineChart series={visible.map((s) => s.series)} highlight={highlight} onHighlight={setHighlight} />
        {[{ title: 'Candidats déclarés', list: tracked }].map(
          (grp) =>
            grp.list.length > 0 && (
              <div key={grp.title} style={{ marginTop: 10 }}>
                <div className="tiny" style={{ marginBottom: 6 }}>
                  {grp.title}
                </div>
                <div className="row wrap" style={{ gap: 6 }}>
                  {grp.list.map((s) => {
                    const on = isShown(s);
                    return (
                      <button
                        key={s.name}
                        className={'chip' + (on ? ' on' : '')}
                        onClick={() => setShown({ ...shown, [s.name]: !on })}
                        onMouseEnter={() => setHighlight(s.name)}
                        onMouseLeave={() => setHighlight(null)}
                        style={on ? { borderColor: s.color, background: 'transparent', color: 'var(--text)' } : undefined}
                      >
                        <span className="dot" style={{ background: on ? s.color : 'var(--border)' }} />
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ),
        )}
        <div className="tiny" style={{ marginTop: 10 }}>
          Seuls les candidats déclarés sont affichés. Les sondages testent souvent plusieurs hypothèses (ex. : Le Pen <i>ou</i>{' '}
          Bardella pour le RN) : chaque candidat est moyenné sur les scénarios où il est testé. Source : {POLLS.source} · mis à jour le{' '}
          {formatDate(POLLS.updatedAt)}.
        </div>
      </div>

      <div className="spacer" />
      <div className="card">
          <div className="section-title">Derniers sondages publiés (1ᵉʳ tour, moyenne des hypothèses)</div>
          <div className="scroll-hint" aria-hidden="true">
            Faites glisser le tableau pour voir tous les candidats →
          </div>
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Tableau des derniers sondages">
            <table className="poll-table latest-polls">
              <thead>
                <tr>
                  <th>Institut</th>
                  <th className="col-date">Date</th>
                  {tableNames.map((n) => (
                    <th key={n}>
                      <span className="th-dot" style={{ background: colorFor(n) }} aria-hidden="true" />
                      {n.split(' ').slice(-1)[0]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {latestPolls.map((p, i) => (
                  <tr key={i}>
                    <td>
                      {/* Nom court de l'institut (« Ipsos »), commanditaires en petit dessous ; sur téléphone, la date aussi. */}
                      <b>{instituteName(p.institute)}</b>
                      {p.n > 1 && <span className="tiny"> · {p.n} hyp.</span>}
                      {p.institute.includes(' pour ') && (
                        <span className="poll-sponsor" title={p.institute}>
                          pour {p.institute.split(' pour ').slice(1).join(' pour ')}
                        </span>
                      )}
                      <div className="poll-date-m tiny">{formatDate(p.fieldEnd, { day: 'numeric', month: 'short' })}</div>
                    </td>
                    <td className="muted col-date">{formatDate(p.fieldEnd, { day: 'numeric', month: 'short' })}</td>
                    {(() => {
                      const best = Math.max(...tableNames.map((n) => p.results[n] ?? -1));
                      return tableNames.map((n) => (
                        <td key={n} className="num">
                          {p.results[n] !== undefined ? (
                            p.results[n] === best ? <b>{String(p.results[n]).replace('.', ',')}</b> : String(p.results[n]).replace('.', ',')
                          ) : (
                            <span className="tiny">–</span>
                          )}
                        </td>
                      ));
                    })()}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      </div>
      <div className="spacer" />
      <div className="card">
          <div className="section-title">Second tour : hypothèses testées</div>
          {secondRound.length === 0 && <div className="small muted">Pas de sondage de second tour disponible.</div>}
          {secondRound.map((m) => (
            <div key={m.k} style={{ marginBottom: 14 }}>
              <div className="row small" style={{ justifyContent: 'space-between', fontWeight: 600 }}>
                <span>{m.a}</span>
                <span>{m.b}</span>
              </div>
              <div className="row" style={{ gap: 0, height: 26, borderRadius: 8, overflow: 'hidden', marginTop: 4 }}>
                <div style={{ width: `${(m.va / (m.va + m.vb)) * 100}%`, background: colorFor(m.a), color: textOn(colorFor(m.a)), fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', paddingLeft: 8, height: '100%' }}>
                  {pct(m.va, 0)}
                </div>
                <div style={{ flex: 1, background: colorFor(m.b), color: textOn(colorFor(m.b)), fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 8, height: '100%' }}>
                  {pct(m.vb, 0)}
                </div>
              </div>
              <div className="tiny">
                Moyenne des {Math.min(4, m.n)} derniers sondages · dernier le {formatDate(m.last)}
              </div>
            </div>
          ))}
        </div>

      <div className="spacer" />
      <div className="grid-2 even">
        <QualifyChances stats={statsEvery} />
        <RunoffSimulator stats={statsEvery} />
      </div>
      <div className="spacer" />
      <PastPolls />
    </>
  );
}
