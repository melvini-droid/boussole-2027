import { useMemo, useState } from 'react';
import { ISSUES, ISSUE_BY_KEY, THEMES } from '../data/issues';
import { ISSUE_SUMMARY, useIssueDetail } from '../lib/issueDetails';
import { CANDIDATES, CANDIDATE_BY_ID } from '../lib/data';
import { stanceLabel } from '../lib/quiz';
import { Avatar, OUTCOME_INFO, OUTCOMES, OutcomeBadge, outcomeClass, StanceBar } from '../components/ui';
import type { Issue, IssueDetail, Outcome, Precedent } from '../types';
import { hrefFor, isIdeaView, type Nav } from '../lib/route';
import { latestShareById } from '../lib/polls';
import { sortCandidates, useCandOrder } from '../lib/order';
import { ByCandidate, StanceMatrix } from '../components/IdeaViews';
import { SharePage } from '../components/SharePage';
import { useTitle } from '../lib/useTitle';
import { IssueSummary } from '../components/EasyText';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Verdict retenu pour un précédent (le fichier de détail peut corriger le verdict d'origine). */
function outcomeOf(issue: Issue, k: number): Outcome {
  return ISSUE_SUMMARY[issue.key]?.outcomes?.[k] ?? issue.precedents[k].outcome;
}

function camps(key: string) {
  const known = CANDIDATES.filter((c) => c.issues[key] !== undefined);
  return {
    pour: known.filter((c) => c.issues[key] >= 0.5).sort((a, b) => b.issues[key] - a.issues[key]),
    neutre: known.filter((c) => c.issues[key] > -0.5 && c.issues[key] < 0.5),
    contre: known.filter((c) => c.issues[key] <= -0.5).sort((a, b) => a.issues[key] - b.issues[key]),
  };
}

const DIFFICULTY: Record<string, { label: string; n: number }> = {
  faible: { label: 'Mise en œuvre simple', n: 1 },
  moyenne: { label: 'Mise en œuvre exigeante', n: 2 },
  élevée: { label: 'Mise en œuvre difficile', n: 3 },
};

const VIEWS = [
  { key: 'dossiers', label: 'Les dossiers', id: undefined },
  { key: 'tableau', label: 'Qui pense quoi', id: 'tableau' },
  { key: 'candidat', label: 'Par candidat', id: 'par-candidat' },
] as const;

export default function IdeasPage({ nav, id }: { nav: Nav; id?: string }) {
  const [q, setQ] = useState('');
  const [theme, setTheme] = useState('');
  // Candidats classés selon les sondages ou par ordre alphabétique (colonnes du tableau, sélecteur « par candidat »).
  const sortPref = useCandOrder();
  const share = useMemo(() => latestShareById(), []);
  const order = useMemo(() => sortCandidates(CANDIDATES, sortPref, share), [sortPref, share]);
  const view = id === 'tableau' ? 'tableau' : isIdeaView(id) ? 'candidat' : 'dossiers';
  const cid = view === 'candidat' ? id?.split(',')[1] : undefined;
  useTitle(
    id && ISSUE_BY_KEY[id]
      ? ISSUE_BY_KEY[id].title
      : view === 'tableau'
        ? 'Qui pense quoi · Idées'
        : view === 'candidat'
          ? `${CANDIDATE_BY_ID[cid ?? '']?.name ?? order[0].name} · Ses idées`
          : 'Idées & histoire',
  );
  if (id && ISSUE_BY_KEY[id]) return <IdeaDetail key={id} id={id} nav={nav} />;

  const list = ISSUES.filter(
    (i) => (!theme || i.theme === theme) && (!q || norm(i.title + ' ' + i.summary + ' ' + i.theme).includes(norm(q))),
  );
  const themes = THEMES.filter((t) => list.some((i) => i.theme === t));

  return (
    <>
      <h1 className="page-title">Comprendre les idées</h1>
      <p className="page-sub">
        {ISSUES.length} propositions qui structurent la campagne, analysées comme un dossier : l'enjeu, ce que proposent précisément les
        candidats, le coût, qui y gagne et qui y perd, la faisabilité juridique et, surtout, <b>le bilan des expériences comparables</b>{' '}
        en France et à l'étranger.
      </p>

      <nav className="view-switch" aria-label="Façons de parcourir les idées" data-nav-anchor>
        {VIEWS.map((v) => (
          <a key={v.key} href={hrefFor('idees', v.id)} className={view === v.key ? 'on' : ''} aria-current={view === v.key ? 'page' : undefined}>
            {v.label}
          </a>
        ))}
      </nav>

      {view === 'candidat' ? (
        <ByCandidate cid={cid} order={order} />
      ) : (
        <>
          {view === 'dossiers' && <VerdictLegend />}

          <div className="row wrap" style={{ gap: 10, margin: '20px 0 8px' }}>
            <input className="search" placeholder="Rechercher une idée (retraite, cannabis, Europe…)" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="search theme-select" aria-label="Thème" value={theme} onChange={(e) => setTheme(e.target.value)}>
              <option value="">Tous les thèmes</option>
              {THEMES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <div className="row wrap theme-chips" style={{ gap: 6 }}>
              <button className={'chip' + (!theme ? ' on' : '')} onClick={() => setTheme('')}>
                Tous les thèmes
              </button>
              {THEMES.map((t) => (
                <button key={t} className={'chip' + (theme === t ? ' on' : '')} onClick={() => setTheme(theme === t ? '' : t)}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          {view === 'tableau' && list.length > 0 && <StanceMatrix list={list} order={order} />}
          {view === 'dossiers' &&
            themes.map((t) => (
              <section key={t} className="dossier-section">
                <h2 className="dossier-theme">{t}</h2>
                {list
                  .filter((i) => i.theme === t)
                  .map((i) => (
                    <IdeaRow key={i.key} i={i} nav={nav} />
                  ))}
              </section>
            ))}
          {list.length === 0 && <p className="muted">Aucune idée ne correspond à la recherche.</p>}
        </>
      )}
    </>
  );
}

function IdeaRow({ i, nav }: { i: Issue; nav: Nav }) {
  const { pour, contre } = camps(i.key);
  const det = ISSUE_SUMMARY[i.key];
  const outcomes = i.precedents.map((_, k) => outcomeOf(i, k));
  return (
    <button className="dossier" onClick={() => nav('idees', i.key)}>
      <div className="dossier-main">
        <h3 className="idea-title">{i.title}</h3>
        <p className="dossier-summary">
          <IssueSummary i={i} max={230} />
        </p>
        {det?.vehicle && det.difficulty && (
          <div className="dossier-meta">
            <span>
              <span className="meta-label">Outil :</span> {det.vehicle}
            </span>
            <span>
              <Difficulty level={det.difficulty} />
            </span>
          </div>
        )}
      </div>
      <div className="dossier-side">
        <div className="camp">
          <span className="camp-label pos">Pour · {pour.length}</span>
          <span className="avatars">
            {pour.map((c) => (
              <span key={c.id} title={`${c.name} : ${stanceLabel(c.issues[i.key]).toLowerCase()}`}>
                <Avatar c={c} size={24} />
              </span>
            ))}
          </span>
        </div>
        <div className="camp">
          <span className="camp-label neg">Contre · {contre.length}</span>
          <span className="avatars">
            {contre.map((c) => (
              <span key={c.id} title={`${c.name} : ${stanceLabel(c.issues[i.key]).toLowerCase()}`}>
                <Avatar c={c} size={24} />
              </span>
            ))}
          </span>
        </div>
        <div className="camp">
          <span className="camp-label">
            {i.precedents.length} précédent{i.precedents.length > 1 ? 's' : ''} étudié{i.precedents.length > 1 ? 's' : ''}
          </span>
          <span className="verdict-strip">
            {outcomes.map((o, k) => (
              <span key={k} className={'verdict-cell ' + outcomeClass(o)} title={`${i.precedents[k].title} — ${OUTCOME_INFO[o].label}`} />
            ))}
          </span>
          <span className="verdict-text">
            {OUTCOMES.filter((o) => outcomes.includes(o))
              .map((o) => {
                const n = outcomes.filter((x) => x === o).length;
                return `${n} × ${OUTCOME_INFO[o].label.toLowerCase()}`;
              })
              .join(' · ')}
          </span>
        </div>
      </div>
    </button>
  );
}

function Difficulty({ level }: { level: string }) {
  const d = DIFFICULTY[level] ?? DIFFICULTY.moyenne;
  return (
    <span className="difficulty" title={d.label}>
      {[1, 2, 3].map((n) => (
        <span key={n} className={n <= d.n ? 'on' : ''} />
      ))}{' '}
      {d.label}
    </span>
  );
}

function VerdictLegend() {
  return (
    <details className="verdict-legend">
      <summary>Comment lire les bilans des précédents ?</summary>
      <p className="small muted" style={{ marginTop: 8 }}>
        Chaque expérience passée est jugée <b>au regard de l'objectif affiché à l'époque par ceux qui l'ont menée</b>, d'après les
        évaluations publiques (cours des comptes, instituts statistiques, études académiques). Le verdict ne dit pas si l'idée est bonne
        ou mauvaise : il dit ce qu'elle a produit, dans son contexte.
      </p>
      <div className="legend-grid">
        {OUTCOMES.map((o) => (
          <div key={o} className="legend-item">
            <OutcomeBadge o={o} />
            <span className="small">{OUTCOME_INFO[o].def}</span>
          </div>
        ))}
      </div>
    </details>
  );
}

const SECTIONS = [
  ['enjeu', "L'enjeu"],
  ['propositions', 'Les propositions'],
  ['debat', 'Le débat'],
  ['impact', 'Coût et impact'],
  ['faisabilite', 'Faisabilité'],
  ['precedents', 'Précédents'],
  ['retenir', 'À retenir'],
] as const;

function IdeaDetail({ id, nav }: { id: string; nav: Nav }) {
  const i = ISSUE_BY_KEY[id];
  // Le dossier complet est chargé à l'ouverture (fichier séparé, quelques Ko).
  const loaded = useIssueDetail(id);
  const det: IssueDetail | undefined = loaded ?? undefined;
  const { pour, neutre, contre } = camps(id);
  const idx = ISSUES.findIndex((x) => x.key === id);
  const prev = ISSUES[(idx - 1 + ISSUES.length) % ISSUES.length];
  const next = ISSUES[(idx + 1) % ISSUES.length];
  const ranked = [...pour, ...neutre, ...contre];
  const measuresOf = (cid: string) => CANDIDATE_BY_ID[cid]?.proposals.filter((p) => p.issue === id) ?? [];
  const go = (sec: string) => document.getElementById('sec-' + sec)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const outcomes = i.precedents.map((_, k) => outcomeOf(i, k));
  if (loaded === undefined) return <div className="page-loading" aria-busy="true">Chargement du dossier…</div>;

  return (
    <>
      <button className="back page-back" onClick={() => nav('idees')}>
        ← Toutes les idées
      </button>
      <div className="kicker">{i.theme}</div>
      <h1 className="page-title">{i.title}</h1>
      <p className="page-sub" style={{ marginBottom: 12 }}>
        <IssueSummary i={i} />
      </p>
      <div style={{ marginBottom: 18 }}>
        <SharePage path={`i/${i.key}/`} title={i.title} text={`${i.title} : qui est pour, qui est contre, et ce que ça a donné ailleurs.`} />
      </div>

      {/* Fiche synthèse */}
      <div className="brief">
        <div className="brief-cell">
          <span className="fact-label">Candidats pour</span>
          <span className="fact-value" style={{ color: 'var(--good)' }}>
            {pour.length}
          </span>
          <span className="avatars">
            {pour.map((c) => (
              <span key={c.id} title={c.name}>
                <Avatar c={c} size={22} />
              </span>
            ))}
          </span>
        </div>
        <div className="brief-cell">
          <span className="fact-label">Candidats contre</span>
          <span className="fact-value" style={{ color: 'var(--bad)' }}>
            {contre.length}
          </span>
          <span className="avatars">
            {contre.map((c) => (
              <span key={c.id} title={c.name}>
                <Avatar c={c} size={22} />
              </span>
            ))}
          </span>
        </div>
        {det && (
          <div className="brief-cell">
            <span className="fact-label">Mise en œuvre</span>
            <span className="fact-value small-value">{det.implementation.vehicle}</span>
            <Difficulty level={det.implementation.difficulty} />
          </div>
        )}
        <div className="brief-cell">
          <span className="fact-label">Bilan des précédents</span>
          <span className="brief-verdicts">
            {OUTCOMES.filter((o) => outcomes.includes(o)).map((o) => (
              <span key={o} className="small">
                <OutcomeBadge o={o} /> × {outcomes.filter((x) => x === o).length}
              </span>
            ))}
          </span>
        </div>
      </div>

      <nav className="toc" aria-label="Sommaire">
        {SECTIONS.filter(([k]) => det || !['impact', 'faisabilite', 'retenir'].includes(k)).map(([k, l], n) => (
          <button key={k} onClick={() => go(k)}>
            <span className="toc-n">{n + 1}</span> {l}
          </button>
        ))}
      </nav>

      {/* 1. Enjeu */}
      <section id="sec-enjeu" className="brief-section">
        <h2 className="block-title">L'enjeu</h2>
        <div className="grid-2">
          <div>
            {det?.stakes && <p className="prose">{det.stakes}</p>}
            <h3 className="sub-title">Comment ça fonctionne</h3>
            <p className="prose">{i.how}</p>
          </div>
          <div className="card" style={{ alignSelf: 'start' }}>
            <div className="section-title">Chiffres clés</div>
            {i.figures.map((f, k) => (
              <div key={k} className="figure">
                <span className="muted">{f.label}</span>
                <b>{f.value}</b>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Propositions */}
      <section id="sec-propositions" className="brief-section">
        <h2 className="block-title">Ce que proposent les candidats</h2>
        {det?.variants && det.variants.length > 0 && (
          <div className="variants">
            {det.variants.map((v, k) => (
              <div key={k} className="variant">
                <div className="variant-label">{v.label}</div>
                <p className="small" style={{ margin: '4px 0 8px' }}>
                  {v.text}
                </p>
                <div className="row wrap" style={{ gap: 6 }}>
                  {v.candidates
                    .map((cid) => CANDIDATE_BY_ID[cid])
                    .filter(Boolean)
                    .map((c) => (
                      <button key={c.id} className="chip" onClick={() => nav('candidats', c.id)}>
                        <span className="dot" style={{ background: c.color }} />
                        {c.name}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="card" style={{ marginTop: 16 }}>
          <div className="section-title">Position de chaque candidat déclaré</div>
          <div className="who-table">
            {ranked.map((c) => {
              const ms = measuresOf(c.id);
              return (
                <button key={c.id} className="who-row" onClick={() => nav('candidats', c.id)}>
                  <span className="who-name">
                    <Avatar c={c} size={28} /> <b>{c.name}</b>
                  </span>
                  <span className="who-stance">
                    <StanceBar v={c.issues[id]} />
                    <span className="small">
                      {stanceLabel(c.issues[id])}
                      {c.issuesConfidence?.[id] === 'faible' && <span className="tiny"> · estimation</span>}
                    </span>
                  </span>
                  <span className="who-measure small muted">{ms.length ? ms.map((m) => m.text).join(' ') : '—'}</span>
                </button>
              );
            })}
          </div>
          {CANDIDATES.length > ranked.length && (
            <div className="tiny" style={{ marginTop: 8 }}>
              Position non connue : {CANDIDATES.filter((c) => c.issues[id] === undefined).map((c) => c.name).join(', ')}.
            </div>
          )}
        </div>
      </section>

      {/* 3. Débat */}
      <section id="sec-debat" className="brief-section">
        <h2 className="block-title">Le débat</h2>
        <div className="pros-cons">
          <div className="pros">
            <h4>Arguments des partisans</h4>
            <ul className="small">
              {i.pros.map((p, k) => (
                <li key={k}>{p}</li>
              ))}
            </ul>
          </div>
          <div className="cons">
            <h4>Arguments des opposants</h4>
            <ul className="small">
              {i.cons.map((p, k) => (
                <li key={k}>{p}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {det && (
        <>
          {/* 4. Coût et impact */}
          <section id="sec-impact" className="brief-section">
            <h2 className="block-title">Coût et impact : qui paie, qui gagne ?</h2>
            <p className="prose">{det.cost}</p>
            <div className="pros-cons">
              <div className="pros">
                <h4>Qui y gagne</h4>
                <ul className="small">
                  {det.winners.map((w, k) => (
                    <li key={k}>{w}</li>
                  ))}
                </ul>
              </div>
              <div className="cons">
                <h4>Qui y perd ou paie</h4>
                <ul className="small">
                  {det.losers.map((w, k) => (
                    <li key={k}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* 5. Faisabilité */}
          <section id="sec-faisabilite" className="brief-section">
            <h2 className="block-title">Faisabilité : que faut-il pour l'appliquer ?</h2>
            <div className="feasibility">
              <div>
                <span className="fact-label">Outil juridique</span>
                <div className="fact-value small-value">{det.implementation.vehicle}</div>
                <Difficulty level={det.implementation.difficulty} />
              </div>
              <p className="prose" style={{ margin: 0 }}>
                {det.implementation.text}
              </p>
            </div>
          </section>
        </>
      )}

      {/* 6. Précédents */}
      <section id="sec-precedents" className="brief-section">
        <h2 className="block-title">Ça a déjà été tenté : quel bilan ?</h2>
        <p className="block-sub">
          Chaque cas est jugé au regard de <b>l'objectif affiché à l'époque</b>, d'après les évaluations publiques disponibles. Un
          contexte différent peut produire des effets différents.
        </p>
        <VerdictLegend />
        <div className="cases">
          {i.precedents.map((p, k) => (
            <CaseStudy key={k} p={p} o={outcomes[k]} d={det?.precedents?.[k]} n={k + 1} />
          ))}
        </div>
      </section>

      {/* 7. À retenir */}
      {det?.takeaway && (
        <section id="sec-retenir" className="brief-section">
          <h2 className="block-title">Ce qu'il faut retenir</h2>
          <div className="takeaway">{det.takeaway}</div>
        </section>
      )}

      {det?.sources && det.sources.length > 0 && (
        <div className="sources">
          <span className="section-title">Sources</span>
          <ol>
            {det.sources.map((s, k) => (
              <li key={k}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="pager">
        <button className="btn" onClick={() => nav('idees', prev.key)}>
          ← {prev.title}
        </button>
        <button className="btn" onClick={() => nav('idees', next.key)}>
          {next.title} →
        </button>
      </div>
    </>
  );
}

function CaseStudy({ p, o, d, n }: { p: Precedent; o: Outcome; d?: IssueDetail['precedents'][number]; n: number }) {
  return (
    <article className={'case ' + outcomeClass(o)}>
      <header className="case-head">
        <div>
          <div className="case-n">Cas {n}</div>
          <h3 className="case-title">{p.title}</h3>
          <div className="tiny">
            {p.where} · {p.when}
          </div>
        </div>
        <OutcomeBadge o={o} />
      </header>
      <dl className="case-grid">
        <dt>Ce qui a été fait</dt>
        <dd>{p.what}</dd>
        {d?.objective && (
          <>
            <dt>Objectif affiché</dt>
            <dd>{d.objective}</dd>
          </>
        )}
        <dt>Ce qui s'est passé</dt>
        <dd>{p.result}</dd>
        <dt>Pourquoi « {OUTCOME_INFO[o].label.toLowerCase()} »</dt>
        <dd>{d?.verdictWhy ?? OUTCOME_INFO[o].def}</dd>
        {d?.lesson && (
          <>
            <dt>Leçon pour 2027</dt>
            <dd className="lesson">{d.lesson}</dd>
          </>
        )}
      </dl>
      {p.source && (
        <a className="tiny" href={p.source} target="_blank" rel="noreferrer">
          Source
        </a>
      )}
    </article>
  );
}
