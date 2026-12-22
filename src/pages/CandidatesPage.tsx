import { useEffect, useMemo, useRef, useState } from 'react';
import { AxisScale, Avatar, Delta, StanceBar } from '../components/ui';
import Compass from '../components/Compass';
import LineChart from '../components/LineChart';
import PositionExplainer, { DirectionTag } from '../components/PositionExplainer';
import { AXES, CANDIDATES, CANDIDATE_BY_ID, driftSummary, ecoLabel, fmtScore, formatDate, pct, position, socLabel } from '../lib/data';
import { NEWS_UPDATED_AT, useNews } from '../lib/news';
import { computePollStats, type PollStat } from '../lib/polls';
import { getOrder, surnameKey } from '../lib/order';
import { SharePage } from '../components/SharePage';
import RecentChanges from '../components/RecentChanges';
import PositionTimeline from '../components/PositionTimeline';
import { stanceLabel } from '../lib/quiz';
import { ISSUES, THEMES } from '../data/issues';
import type { Candidate, Proposal } from '../types';
import { hrefFor, type Nav } from '../lib/route';
import { useTitle } from '../lib/useTitle';
import { CandidateSummary } from '../components/EasyText';

type Sort = 'polls' | 'eco' | 'soc' | 'name';

function flagships(c: Candidate): Proposal[] {
  const f = c.proposals.filter((p) => p.flagship);
  return f.length ? f : c.proposals.slice(0, 3);
}

export default function CandidatesPage({ nav, id }: { nav: Nav; id?: string }) {
  const stats = useMemo(() => computePollStats(), []);
  const [sort, setSort] = useState<Sort>(() => (getOrder() === 'alpha' ? 'name' : 'polls'));
  const [reversed, setReversed] = useState(false);
  useTitle(id && CANDIDATE_BY_ID[id] ? CANDIDATE_BY_ID[id].name : 'Candidats');
  if (id && CANDIDATE_BY_ID[id]) return <CandidateDetail id={id} nav={nav} stats={stats} />;
  const shareOf = (cid: string) => stats.find((s) => s.id === cid);
  const sorted = [...CANDIDATES].sort((a, b) => {
    if (sort === 'eco') return a.eco - b.eco;
    if (sort === 'soc') return a.soc - b.soc;
    if (sort === 'name') return surnameKey(a.name).localeCompare(surnameKey(b.name), 'fr');
    return (shareOf(b.id)?.latest ?? -1) - (shareOf(a.id)?.latest ?? -1);
  });
  if (reversed) sorted.reverse();
  // Ordre affiché, en clair : [début, fin] de la liste dans le sens par défaut.
  const ends: Record<Sort, [string, string]> = {
    polls: ['du plus haut', 'au plus bas dans les sondages'],
    eco: ['du plus ' + AXES.eco.left.toLowerCase(), 'au plus ' + AXES.eco.right.toLowerCase()],
    soc: ['du plus ' + AXES.soc.left.toLowerCase(), 'au plus ' + AXES.soc.right.toLowerCase()],
    name: ['de A', 'à Z'],
  };
  const orderLabel = (() => {
    const [from, to] = ends[sort];
    if (!reversed) return `${from[0].toUpperCase()}${from.slice(1)} ${to}`;
    // sens inverse : on échange les deux extrémités en gardant la fin de phrase (« dans les sondages »)
    if (sort === 'polls') return 'Du plus bas au plus haut dans les sondages';
    if (sort === 'name') return 'De Z à A';
    return `Du plus ${to.replace('au plus ', '')} au plus ${from.replace('du plus ', '')}`;
  })();
  const pickSort = (k: Sort) => {
    if (k === sort) setReversed((r) => !r);
    else {
      setSort(k);
      setReversed(false);
    }
  };

  return (
    <>
      <h1 className="page-title">Les candidats déclarés</h1>
      <p className="page-sub">
        {CANDIDATES.length} candidatures déclarées à ce jour. Pour chacun : sa ligne politique, ses mesures phares et, surtout, ce qui
        justifie sa place sur l'échiquier. Les candidatures ne deviendront officielles qu'après validation des 500 parrainages par le
        Conseil constitutionnel (mars 2027).
      </p>

      <Spectrum nav={nav} />

      <div className="compare-cta">
        <a className="btn" href={hrefFor('comparer')}>
          Comparer deux candidats, sujet par sujet →
        </a>
      </div>

      <div className="list-toolbar">
        <span className="section-title" style={{ margin: 0 }}>
          Trier
        </span>
        <div className="segmented">
          {(
            [
              ['polls', 'Sondages'],
              ['eco', 'Économie ◀▶'],
              ['soc', 'Société ◀▶'],
              ['name', 'Nom'],
            ] as [Sort, string][]
          ).map(([k, l]) => (
            <button key={k} className={sort === k ? 'on' : ''} onClick={() => pickSort(k)} aria-pressed={sort === k}>
              {l}
            </button>
          ))}
        </div>
        <button className="sort-reverse" onClick={() => setReversed((r) => !r)} aria-pressed={reversed} title="Inverser l’ordre de la liste">
          <span aria-hidden="true">⇅</span> Inverser l’ordre
        </button>
        <span className="sort-order small muted" aria-live="polite">
          {orderLabel}
        </span>
      </div>

      <div className="profile-list">
        {sorted.map((c) => {
          const s = shareOf(c.id);
          const p = position(c, false);
          return (
            <article key={c.id} className="profile" style={{ ['--c' as string]: c.color }}>
              <button className="profile-main" onClick={() => nav('candidats', c.id)}>
                <div className="profile-id">
                  <Avatar c={c} size={64} />
                  <div style={{ minWidth: 0 }}>
                    <h3 className="cand-name">{c.name}</h3>
                    <div className="small muted">{c.party}</div>
                    {s && (
                      <div className="profile-poll">
                        <b>{pct(s.latest)}</b> <span className="tiny">intentions de vote</span> <Delta v={s.delta90} />{' '}
                        <span className="tiny">sur 3 mois</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="profile-body">
                  <CandidateSummary c={c} className="profile-summary" fallbackBio />
                  <div className="profile-axes">
                    <div>
                      <div className="axis-caption">
                        <span>Économie</span>
                        <b>
                          {ecoLabel(p.eco)} <span className="muted">{fmtScore(p.eco)}</span>
                        </b>
                      </div>
                      <AxisScale axis="eco" value={p.eco} color={c.color} compact />
                      <div className="axis-ends">
                        <span>{AXES.eco.left}</span>
                        <span>{AXES.eco.right}</span>
                      </div>
                    </div>
                    <div>
                      <div className="axis-caption">
                        <span>Société</span>
                        <b>
                          {socLabel(p.soc)} <span className="muted">{fmtScore(p.soc)}</span>
                        </b>
                      </div>
                      <AxisScale axis="soc" value={p.soc} color={c.color} compact />
                      <div className="axis-ends">
                        <span>{AXES.soc.left}</span>
                        <span>{AXES.soc.right}</span>
                      </div>
                    </div>
                  </div>
                  <div className="profile-measures">
                    <div className="section-title" style={{ marginBottom: 6 }}>
                      Mesures phares
                    </div>
                    <ul>
                      {flagships(c).map((m, i) => (
                        <li key={i}>{m.text}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <span className="profile-cta">Fiche détaillée →</span>
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
}

/** Vue d'ensemble : tous les candidats sur chacun des deux axes. */
function Spectrum({ nav }: { nav: Nav }) {
  const ref = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(900);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver((e) => setWidth(e[0].contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  // écart minimal entre deux pastilles d'une même ligne : ~72 px (pastille + nom)
  const minGap = (72 / Math.max(240, width - 48)) * 100;
  const rows: { axis: 'eco' | 'soc'; title: string }[] = [
    { axis: 'eco', title: 'Économie' },
    { axis: 'soc', title: 'Société' },
  ];
  return (
    <section className="card spectrum" ref={ref}>
      <div className="section-title">Vue d'ensemble · positions « programme »</div>
      {rows.map(({ axis, title }) => {
        // empile les candidats proches pour éviter les chevauchements
        const items = [...CANDIDATES].sort((a, b) => a[axis] - b[axis]);
        const lanes: number[] = [];
        const placed = items.map((c) => {
          const x = ((c[axis] + 10) / 20) * 100;
          let lane = 0;
          while (lanes[lane] !== undefined && x - lanes[lane] < minGap) lane++;
          lanes[lane] = x;
          return { c, x, lane };
        });
        const nLanes = Math.max(1, ...placed.map((p) => p.lane + 1));
        return (
          <div key={axis} className="spectrum-row">
            <div className="spectrum-head">
              <b>{title}</b> <span className="tiny">{AXES[axis].question}</span>
            </div>
            <div className="spectrum-track" style={{ height: 10 + nLanes * 50 }}>
              <span className="spectrum-line" />
              <span className="spectrum-zero" />
              {placed.map(({ c, x, lane }) => (
                <button
                  key={c.id}
                  className="spectrum-pin"
                  style={{ left: x + '%', top: 4 + lane * 50 }}
                  onClick={() => nav('candidats', c.id)}
                  title={`${c.name} — ${axis === 'eco' ? ecoLabel(c[axis]) : socLabel(c[axis])} (${fmtScore(c[axis])})`}
                >
                  <Avatar c={c} size={32} />
                  <span className="spectrum-name">{c.name.split(' ').slice(-1)[0]}</span>
                </button>
              ))}
            </div>
            <div className="axis-ends">
              <span>◀ {AXES[axis].left}</span>
              <span>Centre</span>
              <span>{AXES[axis].right} ▶</span>
            </div>
          </div>
        );
      })}
    </section>
  );
}

function CandidateDetail({ id, nav, stats }: { id: string; nav: Nav; stats: PollStat[] }) {
  const c = CANDIDATE_BY_ID[id];
  const p = position(c, false);
  const s = stats.find((x) => x.id === id);
  const news = useNews(id);
  const d = driftSummary(c);
  const themes = Array.from(new Set(c.proposals.map((pr) => pr.theme)));
  const known = ISSUES.filter((is) => c.issues[is.key] !== undefined);

  return (
    <>
      <button className="back page-back" onClick={() => nav('candidats')}>
        ← Tous les candidats
      </button>

      {/* En-tête */}
      <section className="hero" style={{ ['--c' as string]: c.color }}>
        <div className="hero-id">
          <Avatar c={c} size={92} />
          <div style={{ minWidth: 0 }}>
            <div className="hero-party">{c.party}</div>
            <h1 className="page-title" style={{ margin: '2px 0 6px' }}>
              {c.name}
            </h1>
            <div className="muted">
              {c.role}
              {c.born ? ` · naissance en ${c.born}` : ''}
            </div>
          </div>
        </div>
        <CandidateSummary c={c} className="hero-lede" />
        <div className="hero-facts">
          {s && (
            <div className="fact">
              <span className="fact-label">Intentions de vote (moyenne)</span>
              <span className="fact-value fact-accent" style={{ ['--c' as string]: c.color }}>
                {pct(s.latest)}
              </span>
              <span className="small">
                <Delta v={s.delta30} /> <span className="tiny">1 mois</span> · <Delta v={s.delta90} /> <span className="tiny">3 mois</span>
              </span>
            </div>
          )}
          <div className="fact">
            <span className="fact-label">Économie</span>
            <span className="fact-value">{ecoLabel(p.eco)}</span>
            <span className="tiny">{fmtScore(p.eco)}</span>
          </div>
          <div className="fact">
            <span className="fact-label">Société</span>
            <span className="fact-value">{socLabel(p.soc)}</span>
            <span className="tiny">{fmtScore(p.soc)}</span>
          </div>
          {(c.keyFacts ?? []).map((f, i) => (
            <div key={i} className="fact">
              <span className="fact-label">{f.label}</span>
              <span className="fact-value small-value">{f.value}</span>
            </div>
          ))}
        </div>
        <div className="row wrap" style={{ marginTop: 12, justifyContent: 'space-between' }}>
          <span className="tiny">Statut : {c.statusNote}</span>
          <span className="row wrap" style={{ gap: 8 }}>
            <SharePage path={`c/${c.id}/`} title={c.name} text={`${c.name} : positions, mesures et sondages.`} />
            <a className="btn" href={hrefFor('comparer', c.id)}>
              Comparer avec un autre candidat
            </a>
            <a className="btn" href={`./c/${c.id}/feed.xml`} title={`Flux RSS : changements de position de ${c.name} et ses scores dans les nouveaux sondages`}>
              Suivre (RSS)
            </a>
          </span>
        </div>
      </section>

      {/* Mesures phares */}
      <h2 className="block-title">Ses mesures phares</h2>
      <div className="flagship-grid">
        {flagships(c).map((m, i) => (
          <MeasureCard key={i} m={m} nav={nav} big />
        ))}
      </div>

      {/* Positionnement expliqué */}
      <h2 className="block-title">Pourquoi ce positionnement ?</h2>
      <p className="block-sub">
        Chaque axe va de −10 à +10. Le placement repose sur les mesures du programme : voici celles qui le déterminent, et celles qui
        le nuancent.
      </p>
      <div className="grid-2 even">
        <div className="card">
          <PositionExplainer c={c} axis="eco" value={p.eco} nav={nav} />
        </div>
        <div className="card">
          <PositionExplainer c={c} axis="soc" value={p.soc} nav={nav} />
        </div>
      </div>
      <div className="spacer" />
      <div className="grid-2">
        <div className="card">
          <div className="section-title">Sur la boussole, parmi les autres candidats</div>
          <Compass candidates={CANDIDATES} withDrift={false} selected={id} hovered={id} compact />
        </div>
        <div className="card" style={{ alignSelf: 'start' }}>
          <div className="section-title">Ses déclarations récentes changent-elles la donne ?</div>
          <div className={'drift-line big' + (d.moved ? ' moved' : '')}>{d.text}</div>
          {c.drift?.note && <p className="small">{c.drift.note}</p>}
          {c.drift && (
            <div className="tiny">
              Analyse automatique des propos et articles récents · {formatDate(c.drift.updatedAt)}. Une inflexion est plafonnée à ±2
              points et lissée dans le temps.
            </div>
          )}
        </div>
      </div>

      {/* Programme complet */}
      <h2 className="block-title">Le programme, thème par thème</h2>
      <div className="card">
        {themes.map((t) => (
          <div key={t} className="theme-block">
            <div className="theme-name">{t}</div>
            <div className="theme-measures">
              {c.proposals
                .filter((pr) => pr.theme === t)
                .map((pr, i) => (
                  <MeasureCard key={i} m={pr} nav={nav} />
                ))}
            </div>
          </div>
        ))}
        {c.proposalsNote && <div className="tiny" style={{ marginTop: 10 }}>Note : {c.proposalsNote}</div>}
      </div>

      {/* Positions sur les sujets */}
      <h2 className="block-title">Sa position sur les {known.length} grands sujets de la campagne</h2>
      <p className="block-sub">
        De « fortement contre » à « fortement pour ». Choisissez un sujet pour comprendre l'idée, ses enjeux et ses précédents, ou{' '}
        <a href={hrefFor('idees', 'par-candidat,' + c.id)}>voyez ses idées classées entre soutenues et rejetées, avec ses mesures</a>.
      </p>
      <div className="card">
        <div className="stance-head">
          <span />
          <span className="stance-scale">
            <span>Contre</span>
            <span>Pour</span>
          </span>
          <span />
        </div>
        {THEMES.map((t) => {
          const list = known.filter((is) => is.theme === t);
          if (!list.length) return null;
          return (
            <div key={t} className="stance-theme">
              <div className="theme-name">{t}</div>
              {list.map((is) => (
                <a
                  key={is.key}
                  href={'#/idees/' + is.key}
                  className="stance-row"
                  onClick={(e) => (e.preventDefault(), nav('idees', is.key))}
                >
                  <span className="stance-title">
                    {is.title}
                    {c.issuesConfidence?.[is.key] === 'faible' && (
                      <span className="tiny" title="Peu de déclarations explicites : position déduite de sa ligne générale">
                        {' '}
                        · estimation
                      </span>
                    )}
                  </span>
                  <StanceBar v={c.issues[is.key]} />
                  <span className="stance-label">{stanceLabel(c.issues[is.key])}</span>
                </a>
              ))}
            </div>
          );
        })}
      </div>

      {/* Évolution des positions */}
      <h2 className="block-title">Ce qui a bougé récemment</h2>
      <div className="card">
        <PositionTimeline c={c} />
        <RecentChanges candidate={c.id} days={90} limit={12} />
      </div>

      {/* Sondages */}
      {s && (
        <>
          <h2 className="block-title">Dynamique dans les sondages</h2>
          <div className="card">
            <LineChart series={[s.series]} height={260} />
            <div className="tiny" style={{ marginTop: 6 }}>
              Moyenne lissée des sondages du 1ᵉʳ tour ({s.nPolls} sondages) ; chaque point est un sondage.{' '}
              <a href="#/sondages" onClick={(e) => (e.preventDefault(), nav('sondages'))}>
                Tous les sondages →
              </a>
            </div>
          </div>
        </>
      )}

      <div className="spacer" />
      <div className="grid-2">
        <div className="card">
          <div className="section-title">Déclarations marquantes</div>
          <div className="timeline">
            {[...c.statements]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((st, i) => (
                <div key={i} className="item">
                  <div className="tiny">
                    {st.approx ? 'vers ' : ''}
                    {formatDate(st.date, st.date.length <= 7 ? { month: 'long', year: 'numeric' } : undefined)} {st.outlet ? `· ${st.outlet}` : ''}
                    {st.paraphrase ? ' · propos résumés' : ''}
                  </div>
                  <div className="small">
                    {st.text}{' '}
                    {st.url && (
                      <a href={st.url} target="_blank" rel="noreferrer" className="tiny">
                        [source]
                      </a>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
        <div className="card">
          <div className="section-title">Dans l'actualité</div>
          {news === undefined ? (
            <div className="small muted">Chargement…</div>
          ) : news.length === 0 ? (
            <div className="small muted">Aucun article récupéré pour l'instant. Le flux est actualisé chaque jour.</div>
          ) : (
            news.slice(0, 10).map((n, i) => (
              <div key={i} className="news-item">
                <a href={n.url} target="_blank" rel="noreferrer" className="small" style={{ fontWeight: 600 }}>
                  {n.title}
                </a>
                <span className="tiny">
                  {formatDate(n.date)} {n.source ? `· ${n.source}` : ''}
                </span>
              </div>
            ))
          )}
          {NEWS_UPDATED_AT && <div className="tiny" style={{ marginTop: 8 }}>Dernière actualisation : {formatDate(NEWS_UPDATED_AT)}</div>}
        </div>
      </div>
    </>
  );
}

function MeasureCard({ m, nav, big }: { m: Proposal; nav: Nav; big?: boolean }) {
  return (
    <div className={'measure' + (big ? ' big' : '')}>
      {big && <div className="measure-theme">{m.theme}</div>}
      <div className="measure-text">{m.text}</div>
      {(m.eco || m.soc) && (
        <div className="measure-tags">
          {m.eco ? <DirectionTag axis="eco" weight={m.eco} /> : null}
          {m.soc ? <DirectionTag axis="soc" weight={m.soc} /> : null}
        </div>
      )}
      {m.why && <div className="measure-why">{m.why}</div>}
      <div className="measure-links">
        {m.issue && ISSUES.some((i) => i.key === m.issue) && (
          <a href={'#/idees/' + m.issue} onClick={(e) => (e.preventDefault(), nav('idees', m.issue))}>
            Comprendre l'idée et ses précédents →
          </a>
        )}
        {m.source && (
          <a href={m.source} target="_blank" rel="noreferrer" className="tiny">
            Source
          </a>
        )}
      </div>
    </div>
  );
}
