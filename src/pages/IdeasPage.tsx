import { useState } from 'react';
import { ISSUES, ISSUE_BY_KEY, THEMES } from '../data/issues';
import { CANDIDATES } from '../lib/data';
import { Avatar, OutcomeBadge } from '../components/ui';
import type { Outcome } from '../types';
import type { Nav } from '../App';

export default function IdeasPage({ nav, id }: { nav: Nav; id?: string }) {
  const [q, setQ] = useState('');
  const [theme, setTheme] = useState('');
  if (id && ISSUE_BY_KEY[id]) return <IdeaDetail id={id} nav={nav} />;

  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const list = ISSUES.filter(
    (i) => (!theme || i.theme === theme) && (!q || norm(i.title + ' ' + i.summary + ' ' + i.theme).includes(norm(q))),
  );

  return (
    <>
      <h1 className="page-title">Comprendre les idées</h1>
      <p className="page-sub">
        Pour chaque grande proposition de la campagne : ce que ça veut dire, les arguments pour et contre, et surtout{' '}
        <b>ce qu'ont donné les tentatives similaires en France ou à l'étranger</b> — pour juger si une idée est vraiment nouvelle, et si
        elle a marché ailleurs.
      </p>
      <div className="row wrap" style={{ gap: 10, marginBottom: 16 }}>
        <input className="search" placeholder="Rechercher une idée (ex. retraite, cannabis…)" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="row wrap" style={{ gap: 6 }}>
          <button className={'chip' + (!theme ? ' on' : '')} onClick={() => setTheme('')}>
            Tous
          </button>
          {THEMES.map((t) => (
            <button key={t} className={'chip' + (theme === t ? ' on' : '')} onClick={() => setTheme(theme === t ? '' : t)}>
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="idea-grid">
        {list.map((i) => {
          const counts = i.precedents.reduce<Record<string, number>>((a, p) => ((a[p.outcome] = (a[p.outcome] ?? 0) + 1), a), {});
          const pour = CANDIDATES.filter((c) => (c.issues[i.key] ?? 0) >= 1);
          return (
            <button key={i.key} className="idea-card" onClick={() => nav('idees', i.key)}>
              <span className="tiny" style={{ textTransform: 'uppercase', fontWeight: 700, letterSpacing: '.05em' }}>
                {i.theme}
              </span>
              <div style={{ fontWeight: 700, fontSize: 16.5 }}>{i.title}</div>
              <div className="small muted" style={{ flex: 1 }}>
                {i.summary.length > 170 ? i.summary.slice(0, 167).replace(/\s\S*$/, '') + '…' : i.summary}
              </div>
              <div className="row wrap" style={{ gap: 6 }}>
                {Object.entries(counts).map(([o, n]) => (
                  <span key={o} className="row" style={{ gap: 3 }}>
                    <OutcomeBadge o={o as Outcome} />
                    {n > 1 && <span className="tiny">×{n}</span>}
                  </span>
                ))}
              </div>
              {pour.length > 0 && (
                <div className="row" style={{ gap: 4 }}>
                  <span className="tiny" style={{ marginRight: 4 }}>
                    Pour :
                  </span>
                  {pour.slice(0, 8).map((c) => (
                    <span key={c.id} title={c.name}>
                      <Avatar c={c} size={22} />
                    </span>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}

function IdeaDetail({ id, nav }: { id: string; nav: Nav }) {
  const i = ISSUE_BY_KEY[id];
  const groups = [
    { label: 'Pour', test: (v: number) => v >= 0.5, color: 'var(--good)' },
    { label: 'Neutre / ambigu', test: (v: number) => v > -0.5 && v < 0.5, color: 'var(--text-3)' },
    { label: 'Contre', test: (v: number) => v <= -0.5, color: 'var(--bad)' },
  ];
  const idx = ISSUES.findIndex((x) => x.key === id);
  const next = ISSUES[(idx + 1) % ISSUES.length];

  return (
    <>
      <button className="back" onClick={() => nav('idees')}>
        ← Toutes les idées
      </button>
      <span className="tiny" style={{ textTransform: 'uppercase', fontWeight: 700, letterSpacing: '.05em' }}>
        {i.theme}
      </span>
      <h1 className="page-title">{i.title}</h1>
      <p className="page-sub" style={{ fontSize: 16 }}>
        {i.summary}
      </p>

      <div className="grid-2">
        <div className="card">
          <div className="section-title">Comment ça marche</div>
          <p style={{ marginTop: 0 }}>{i.how}</p>
          <div className="pros-cons">
            <div className="pros">
              <h4>👍 Arguments des partisans</h4>
              <ul className="small">
                {i.pros.map((p, k) => (
                  <li key={k}>{p}</li>
                ))}
              </ul>
            </div>
            <div className="cons">
              <h4>👎 Arguments des opposants</h4>
              <ul className="small">
                {i.cons.map((p, k) => (
                  <li key={k}>{p}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="section-title">Chiffres clés</div>
            {i.figures.map((f, k) => (
              <div key={k} className="figure">
                <span className="muted">{f.label}</span>
                <b>{f.value}</b>
              </div>
            ))}
          </div>
          <div className="card">
            <div className="section-title">Qui en pense quoi ?</div>
            {groups.map((g) => {
              const list = CANDIDATES.filter((c) => c.issues[id] !== undefined && g.test(c.issues[id]));
              if (!list.length) return null;
              return (
                <div key={g.label} style={{ marginBottom: 10 }}>
                  <div className="small" style={{ fontWeight: 700, color: g.color, marginBottom: 6 }}>
                    {g.label}
                  </div>
                  <div className="row wrap" style={{ gap: 6 }}>
                    {list.map((c) => (
                      <button key={c.id} className="chip" onClick={() => nav('candidats', c.id)}>
                        <span className="dot" style={{ background: c.color }} />
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="spacer" />
      <div className="card">
        <div className="section-title">Ça a déjà été fait ? Qu'est-ce que ça a donné ?</div>
        <div className="precedent-grid">
          {i.precedents.map((p, k) => (
            <div key={k} className="precedent">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{p.title}</div>
                  <div className="tiny">
                    {p.where} · {p.when}
                  </div>
                </div>
                <OutcomeBadge o={p.outcome} />
              </div>
              <div className="small">{p.what}</div>
              <div className="small muted">
                <b>Résultat : </b>
                {p.result}
              </div>
              {p.source && (
                <a className="tiny" href={p.source} target="_blank" rel="noreferrer">
                  Source
                </a>
              )}
            </div>
          ))}
        </div>
        <div className="tiny" style={{ marginTop: 12 }}>
          Le verdict (« succès », « mitigé », « échec ») juge le résultat au regard de l'objectif annoncé à l'époque, d'après les
          évaluations publiques disponibles. Un contexte différent peut produire des effets différents.
        </div>
      </div>
      <div className="spacer" />
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn" onClick={() => nav('idees', next.key)}>
          Idée suivante : {next.title} →
        </button>
      </div>
    </>
  );
}
