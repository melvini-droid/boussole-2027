import { useEffect, useRef, useState, type ReactNode } from 'react';
import BudgetSimulator from '../components/BudgetSimulator';
import DonutChart from '../components/DonutChart';
import DecadeCompare from '../components/DecadeCompare';
import { HISTORY } from '../data/france-history';
import {
  DEBT,
  ECONOMY,
  IMMIGRATION,
  PUBLIC_FINANCES_2025,
  PUBLIC_SPENDING_2025,
  SECURITY,
  STATE_BUDGET_2026,
  STATS_CHECKED_AT,
  WORK,
  type CrimeStat,
  type Source,
} from '../data/france-stats';
import { formatDate } from '../lib/data';
import type { Nav } from '../lib/route';
import { useTitle } from '../lib/useTitle';

/* ───────── Mise en forme ───────── */
const nf = (v: number, d = 0) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const md = (v: number, d = 1) => nf(v / 1e9, d) + ' Md€';
const mil = (v: number, d = 1) => nf(v / 1e6, d) + ' millions';
const pctS = (v: number, d = 1) => nf(v, d) + ' %';
const signed = (v: number, d = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d);

const YEAR_MS = 365.25 * 86400000;
const DEBT_T0 = new Date(DEBT.asOf).getTime();
const DEBT_PER_YEAR = DEBT.amount - DEBT.amountYearBefore;
const DEBT_PER_MS = DEBT_PER_YEAR / YEAR_MS;
const debtAt = (t: number) => DEBT.amount + (t - DEBT_T0) * DEBT_PER_MS;

/* ───────── Écrans ───────── */
const SCREENS = [
  { key: 'dette', label: 'Dette' },
  { key: 'budget', label: 'Où va l’argent' },
  { key: 'simulateur', label: 'Simulateur de budget' },
  { key: 'economie', label: 'PIB & croissance' },
  { key: 'travail', label: 'Travail & retraites' },
  { key: 'securite', label: 'Délits & crimes' },
  { key: 'immigration', label: 'Immigration' },
] as const;
type ScreenKey = (typeof SCREENS)[number]['key'];

export default function FiguresPage({ nav, id }: { nav: Nav; id?: string }) {
  const idx = Math.max(0, SCREENS.findIndex((s) => s.key === id));
  const screen = SCREENS[idx].key as ScreenKey;
  const prev = SCREENS[idx - 1];
  const next = SCREENS[idx + 1];
  useTitle(`${SCREENS[idx].label} · La France en chiffres`);

  return (
    <>
      <h1 className="page-title">La France en chiffres</h1>
      <p className="page-sub">
        Les chiffres officiels essentiels pour comprendre le pays avant de voter : dette, budget, économie, emploi, retraites,
        délinquance, immigration. Pour chaque écran, les chiffres, ce qu’ils veulent dire et leur source.
      </p>

      <nav className="screen-nav" aria-label="Écrans des chiffres clés" data-nav-anchor>
        {SCREENS.map((s, i) => (
          <button key={s.key} className={'screen-tab' + (s.key === screen ? ' on' : '')} onClick={() => nav('chiffres', s.key)} aria-current={s.key === screen ? 'page' : undefined}>
            <span className="screen-num">{String(i + 1).padStart(2, '0')}</span>
            {s.label}
          </button>
        ))}
      </nav>

      {screen === 'dette' && <DebtScreen />}
      {screen === 'budget' && <BudgetScreen />}
      {screen === 'simulateur' && <BudgetSimulator />}
      {screen === 'economie' && <EconomyScreen />}
      {screen === 'travail' && <WorkScreen />}
      {screen === 'securite' && <SecurityScreen />}
      {screen === 'immigration' && <ImmigrationScreen />}

      <div className="screen-pager">
        {prev ? (
          <button className="btn" onClick={() => nav('chiffres', prev.key)}>
            ← {prev.label}
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button className="btn primary" onClick={() => nav('chiffres', next.key)}>
            {next.label} →
          </button>
        )}
      </div>
      <p className="tiny" style={{ marginTop: 18 }}>
        Chiffres vérifiés le {formatDate(STATS_CHECKED_AT)} à partir des dernières publications officielles disponibles. Les dates de
        référence diffèrent selon les sources (chaque organisme publie à son rythme) : elles sont indiquées à chaque fois.
      </p>
    </>
  );
}

/* ───────── Briques communes ───────── */
function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'bad' | 'good' }) {
  return (
    <div className="kpi">
      <span className="small" style={{ fontWeight: 600 }}>
        {label}
      </span>
      <span className={'value' + (tone ? ' tone-' + tone : '')}>{value}</span>
      {sub && <span className="small muted">{sub}</span>}
    </div>
  );
}

function Understand({ children }: { children: ReactNode }) {
  return (
    <div className="understand">
      <div className="section-title">Comprendre</div>
      {children}
    </div>
  );
}

function Sources({ list }: { list: Source[] }) {
  return (
    <div className="stat-sources tiny">
      Sources :{' '}
      {list.map((s, i) => (
        <span key={s.url}>
          {i > 0 && ' · '}
          <a href={s.url} target="_blank" rel="noreferrer">
            {s.label}
          </a>
        </span>
      ))}
    </div>
  );
}

function History({ k, intro }: { k: keyof typeof HISTORY; intro: string }) {
  if (HISTORY[k].length === 0) return null;
  return <DecadeCompare key={k} series={HISTORY[k]} intro={intro} />;
}

/* ───────── 1. Dette ───────── */
/**
 * Compteur en temps réel : seul ce petit composant se met à jour (10 fois par seconde, ou chaque
 * seconde si l'utilisateur a demandé moins d'animations), et il s'arrête quand l'onglet est caché.
 */
function DebtTicker() {
  const opened = useRef(Date.now());
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let t: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      if (t === undefined && document.visibilityState === 'visible') t = setInterval(() => setNow(Date.now()), calm ? 1000 : 100);
    };
    const stop = () => {
      if (t !== undefined) clearInterval(t);
      t = undefined;
    };
    const onVis = () => (document.visibilityState === 'visible' ? (setNow(Date.now()), start()) : stop());
    start();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);
  const sinceOpen = (now - opened.current) * DEBT_PER_MS;
  return (
    <>
      <div className="debt-counter" aria-live="off">
        {nf(debtAt(now))} €
      </div>
      <div className="debt-since">
        <b>+{nf(sinceOpen)} €</b> depuis que vous avez ouvert cette page
      </div>
    </>
  );
}

function DebtScreen() {
  const perHead = DEBT.amount / ECONOMY.population;

  return (
    <>
      <div className="card debt-card">
        <div className="section-title">Dette publique estimée, en ce moment</div>
        <DebtTicker />
        <div className="tiny" style={{ marginTop: 10 }}>
          Dernier chiffre officiel : <b>{md(DEBT.amount)}</b> {DEBT.asOfLabel}, soit <b>{pctS(DEBT.pctGdp)} du PIB</b> (Insee). Le compteur
          prolonge le rythme constaté sur un an (fin juin 2025 → fin juin 2026). Prochain chiffre officiel : {DEBT.nextRelease}.
        </div>
      </div>

      <div className="spacer" />
      <div className="section-title">À quelle vitesse la dette augmente-t-elle ?</div>
      <div className="kpi-grid">
        <Stat label="Par an" value={'+' + md(DEBT_PER_YEAR, 0)} sub="fin juin 2025 → fin juin 2026" tone="bad" />
        <Stat label="Par mois" value={'+' + md(DEBT_PER_YEAR / 12)} sub="en moyenne" tone="bad" />
        <Stat label="Par jour" value={'+' + nf(DEBT_PER_YEAR / 365.25 / 1e6) + ' M€'} sub="en moyenne" tone="bad" />
        <Stat label="Par seconde" value={'+' + nf(DEBT_PER_YEAR / (365.25 * 86400)) + ' €'} sub="en moyenne" tone="bad" />
      </div>

      <div className="spacer" />
      <div className="section-title">Ordres de grandeur</div>
      <div className="kpi-grid">
        <Stat label="Dette / PIB" value={pctS(DEBT.pctGdp)} sub={`${pctS(DEBT.pctGdpYearBefore)} un an plus tôt · prévision ${pctS(DEBT.forecast2027PctGdp)} fin 2027`} />
        <Stat label="Par habitant" value={nf(Math.round(perHead / 100) * 100) + ' €'} sub="dette totale ÷ population" />
        <Stat label="Déficit public 2025" value={md(PUBLIC_FINANCES_2025.deficit)} sub={`${pctS(PUBLIC_FINANCES_2025.deficitPctGdp)} du PIB (après ${pctS(PUBLIC_FINANCES_2025.deficitPctGdp2024)} en 2024)`} />
        <Stat label="Intérêts payés en 2025" value={md(PUBLIC_FINANCES_2025.interestApu)} sub={`${pctS(PUBLIC_FINANCES_2025.interestPctGdp)} du PIB, toutes administrations`} />
      </div>

      <div className="spacer" />
      <History k="dette" intro="Dette et déficit des années 60 à aujourd’hui, en part de la richesse produite (PIB) pour pouvoir comparer les époques." />
      <div className="spacer" />
      <Understand>
        <p>
          <b>Déficit et dette, ce n’est pas la même chose.</b> Le <i>déficit</i>, c’est ce qui manque chaque année : en 2025, les
          administrations publiques (État, Sécurité sociale, collectivités) ont dépensé {md(PUBLIC_FINANCES_2025.deficit)} de plus
          qu’elles n’ont encaissé. La <i>dette</i>, c’est l’accumulation de tous les déficits passés : pour les financer, l’État emprunte
          sur les marchés. Tant qu’il y a un déficit, la dette augmente.
        </p>
        <p>
          <b>Pourquoi la rapporter au PIB ?</b> Une dette se juge par rapport aux revenus de celui qui la porte. Le PIB (la richesse
          produite en un an) sert de « revenu » du pays : à {pctS(DEBT.pctGdp, 0)} du PIB, la dette équivaut à près de 14 mois de
          production nationale. Le traité de Maastricht fixe un repère de 60 %.
        </p>
        <p>
          <b>Pourquoi c’est un enjeu ?</b> Avec la remontée des taux d’intérêt, la charge de la dette progresse vite : elle est devenue
          le 3ᵉ poste du budget de l’État en 2026, juste derrière l’école et les armées (voir l’écran « Où va l’argent »). Chaque euro
          d’intérêts est un euro qui ne finance pas un service public.
        </p>
        <p className="small muted">
          La dette « nette » (dette moins la trésorerie et certains actifs des administrations) atteint {md(DEBT.netDebt)} (
          {pctS(DEBT.netDebtPctGdp)} du PIB). Le chiffre de référence en Europe reste la dette brute « au sens de Maastricht », utilisée
          ici.
        </p>
      </Understand>
      <Sources list={[...DEBT.sources, ...PUBLIC_FINANCES_2025.sources]} />
    </>
  );
}

/* ───────── 2. Budget ───────── */
function BudgetScreen() {
  const [view, setView] = useState<'etat' | 'apu'>('etat');
  const [sel, setSel] = useState<string | null>(null);
  const B = STATE_BUDGET_2026;
  const P = PUBLIC_SPENDING_2025;
  const data = view === 'etat' ? B : P;
  const selSlice = data.slices.find((s) => s.key === sel);

  return (
    <>
      <div className="row wrap" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <div className="segmented" role="tablist">
          <button
            className={view === 'etat' ? 'on' : ''}
            onClick={() => {
              setView('etat');
              setSel(null);
            }}
          >
            Budget de l’État 2026
          </button>
          <button
            className={view === 'apu' ? 'on' : ''}
            onClick={() => {
              setView('apu');
              setSel(null);
            }}
          >
            Toute la dépense publique 2025
          </button>
        </div>
      </div>

      <div className="notice small" style={{ marginBottom: 14 }}>
        {view === 'etat' ? (
          <>
            <b>Le budget de l’État</b> : ce que l’État seul prévoit de dépenser en 2026, voté par le Parlement (loi de finances) et
            rangé par ministère. Il ne comprend <b>ni la Sécurité sociale</b> (retraites, assurance maladie, allocations), <b>ni les
            collectivités locales</b> : c’est pourquoi les retraites y apparaissent à peine. Pour tout l’argent public, choisissez
            « Toute la dépense publique ».
          </>
        ) : (
          <>
            <b>Toute la dépense publique</b> : ce que l’ensemble des administrations ont réellement dépensé en 2025, soit l’État{' '}
            <b>plus la Sécurité sociale plus les collectivités locales</b> (régions, départements, communes). D’où un total près de
            quatre fois plus élevé que le budget de l’État, dominé par les retraites et la santé. Les dépenses y sont rangées par
            grande fonction (norme européenne), pas par ministère : les catégories ne se comparent donc pas une à une avec l’autre vue.
          </>
        )}
      </div>

      <div className="card">
        <div className="section-title">
          {view === 'etat'
            ? `Dépenses de l’État en 2026 : ${nf(B.total, 1)} milliards d’euros (loi de finances)`
            : `Toutes les dépenses publiques en 2025 : ${nf(P.total, 1)} milliards d’euros (État + Sécurité sociale + collectivités)`}
        </div>
        <DonutChart slices={data.slices} total={data.total} centerLabel={view === 'etat' ? 'budget de l’État' : 'dépense publique'} selected={sel} onSelect={setSel} />
        {selSlice?.note && (
          <div className="notice" style={{ marginTop: 12 }}>
            <b>{selSlice.label} :</b> {selSlice.note}
          </div>
        )}
        {view === 'etat' && sel === 'autres' && (
          <ul className="others-list small">
            {B.others.map((o) => (
              <li key={o.label}>
                <span>{o.label}</span>
                <b>{nf(o.value, 1)} Md€</b>
              </li>
            ))}
          </ul>
        )}
        <div className="tiny" style={{ marginTop: 10 }}>
          Survolez ou touchez une part pour la détailler{view === 'etat' ? ' ; « Autres missions » ouvre la liste complète' : ''}.
        </div>
      </div>

      <div className="spacer" />
      {view === 'etat' ? (
        <div className="kpi-grid">
          <Stat label="École" value={nf(89.6, 1) + ' Md€'} sub={`${Math.round((89.6 / B.total) * 100)} € sur 100 € de l’État`} />
          <Stat label="Armées" value={nf(66.5, 1) + ' Md€'} sub={`${Math.round((66.5 / B.total) * 100)} € sur 100 €`} />
          <Stat label="Charge de la dette" value={nf(60.3, 1) + ' Md€'} sub={`${Math.round((60.3 / B.total) * 100)} € sur 100 €`} tone="bad" />
          <Stat label="Déficit de l’État prévu" value={nf(B.deficit, 1) + ' Md€'} sub="financé par l’emprunt" tone="bad" />
        </div>
      ) : (
        <div className="kpi-grid">
          <Stat label="Retraites & protection sociale" value={nf(715, 0) + ' Md€'} sub={`${Math.round((715 / P.total) * 100)} € sur 100 € de dépense publique`} />
          <Stat label="Santé" value={nf(267.6, 0) + ' Md€'} sub={`${Math.round((267.6 / P.total) * 100)} € sur 100 €`} />
          <Stat label="Enseignement" value={nf(149.6, 0) + ' Md€'} sub={`${Math.round((149.6 / P.total) * 100)} € sur 100 €`} />
          <Stat label="Dépense publique / PIB" value={pctS(PUBLIC_FINANCES_2025.spendingPctGdp)} sub="l’un des niveaux les plus élevés de l’OCDE" />
        </div>
      )}

      <div className="spacer" />
      <History k="budget" intro="Le poids des dépenses publiques et des impôts dans l’économie, décennie par décennie." />
      <div className="spacer" />
      <Understand>
        <p>
          <b>Deux camemberts, deux réponses.</b> Le <i>budget de l’État</i> (voté chaque année par le Parlement dans la loi de finances)
          finance l’école, l’armée, la police, la justice, la recherche… et les intérêts de sa dette. Mais l’État ne paie pas l’essentiel
          des retraites ni de l’assurance maladie : c’est la <i>Sécurité sociale</i>, qui a son propre budget. D’où le second camembert,
          qui additionne toutes les administrations publiques : les retraites et la santé y pèsent plus de la moitié du total.
        </p>
        <p>
          <b>Ce que le budget de l’État affiché ici exclut :</b> {nf(B.refunds, 1)} Md€ d’impôts rendus (remboursements de TVA aux
          entreprises, crédits d’impôt…), qui sont des recettes en moins plutôt que des politiques publiques, ainsi que les sommes
          reversées directement aux collectivités locales et à l’Union européenne. Les crédits des ministères incluent les cotisations
          retraite de leurs fonctionnaires.
        </p>
        <p>
          <b>Le déficit de l’État</b> ({nf(B.deficit, 1)} Md€ prévus en 2026) représente environ{' '}
          {Math.round((B.deficit / (B.total + B.refunds)) * 100)} % de ses dépenses totales : près d’un euro sur quatre dépensé par
          l’État est emprunté.
        </p>
      </Understand>
      <Sources list={[...B.sources, ...P.sources]} />
    </>
  );
}

/* ───────── 3. Économie ───────── */
function EconomyScreen() {
  const E = ECONOMY;
  const perHead = E.gdp2025 / E.population;
  return (
    <>
      <div className="kpi-grid">
        <Stat label="PIB 2025" value={nf(E.gdp2025 / 1e9, 0) + ' Md€'} sub="richesse produite en France en un an" />
        <Stat label="PIB par habitant" value={nf(Math.round(perHead / 100) * 100) + ' €'} sub="par an, en 2025" />
        <Stat label="Croissance 2025" value={signed(E.growth2025) + ' %'} sub={`après ${signed(E.growth2024)} % en 2024`} />
        {E.quarters.map((q) => (
          <Stat key={q.label} label={'Croissance ' + q.label} value={signed(q.value) + ' %'} sub="par rapport au trimestre précédent" tone={q.value < 0 ? 'bad' : undefined} />
        ))}
        <Stat label="Acquis de croissance 2026" value={signed(E.carryOver2026) + ' %'} sub="si le PIB stagnait au 4ᵉ trimestre" />
      </div>

      <div className="spacer" />
      <div className="card">
        <div className="section-title">Croissance annuelle du PIB en volume</div>
        <GrowthBars
          data={[
            { label: '2024', value: E.growth2024 },
            { label: '2025', value: E.growth2025 },
            { label: '2026 (acquis)', value: E.carryOver2026, hatched: true },
          ]}
        />
      </div>

      <div className="spacer" />
      <History k="economie" intro="Croissance, niveau de vie et population depuis les années 60." />
      <div className="spacer" />
      <Understand>
        <p>
          <b>Le PIB (produit intérieur brut)</b> mesure la valeur de tout ce qui est produit en France en un an : biens, services,
          services publics. C’est aussi la somme des revenus distribués (salaires, profits, impôts sur la production). En 2025, il
          s’élève à {nf(E.gdp2025 / 1e9, 1)} milliards d’euros.
        </p>
        <p>
          <b>La croissance</b> est l’évolution du PIB <i>en volume</i>, c’est-à-dire hors hausse des prix. Après +{nf(E.growth2025)} % en
          2025, l’activité a calé en 2026 : stable au 2ᵉ trimestre, en recul de 0,2 % au 3ᵉ, notamment à cause des exportations. L’
          <i>acquis de croissance</i> ({signed(E.carryOver2026)} %) indique ce que serait la croissance de 2026 si le PIB restait au même
          niveau jusqu’à la fin de l’année.
        </p>
        <p>
          <b>Pourquoi c’est lié à la dette ?</b> Le ratio dette/PIB baisse quand la richesse augmente plus vite que la dette. Une
          croissance faible rend donc la réduction de la dette plus difficile, et pèse sur les recettes fiscales et l’emploi.
        </p>
      </Understand>
      <Sources list={E.sources} />
    </>
  );
}

function GrowthBars({ data }: { data: { label: string; value: number; hatched?: boolean }[] }) {
  const max = Math.max(...data.map((d) => Math.abs(d.value)), 0.5);
  return (
    <div className="growth-bars">
      {data.map((d) => (
        <div key={d.label} className="growth-row">
          <span className="small">{d.label}</span>
          <span className="growth-track">
            <span className={'growth-fill' + (d.hatched ? ' hatched' : '') + (d.value < 0 ? ' neg' : '')} style={{ width: (Math.abs(d.value) / max) * 100 + '%' }} />
          </span>
          <b className="small">{signed(d.value)} %</b>
        </div>
      ))}
    </div>
  );
}

/* ───────── 4. Travail & retraites ───────── */
function WorkScreen() {
  const W = WORK;
  const ratio = W.employed / W.retirees;
  const parts = [
    { label: 'En emploi', value: W.employed, color: '#2f5d8a' },
    { label: 'Chômeurs', value: W.unemployed, color: '#b2321e' },
    { label: 'Retraités', value: W.retirees, color: '#c0762b' },
  ];
  const tot = parts.reduce((s, p) => s + p.value, 0);
  return (
    <>
      <div className="kpi-grid">
        <Stat label="Actifs" value={mil(W.activePopulation)} sub={`personnes en emploi ou au chômage · ${W.yearLabel}`} />
        <Stat label="En emploi" value={mil(W.employed)} sub={`taux d’emploi des 15-64 ans : ${pctS(W.employmentRate)}`} />
        <Stat label="Chômeurs" value={mil(W.unemployed, 2)} sub={`taux de chômage ${pctS(W.unemploymentRate)} · ${W.unemployedLabel}`} tone="bad" />
        <Stat label="Chômage des moins de 25 ans" value={pctS(W.youthUnemploymentRate)} sub="des jeunes actifs" tone="bad" />
        <Stat label="Retraités" value={mil(W.retirees)} sub={`${mil(W.pensioners)} de pensionnés avec les réversions · ${W.retireesLabel}`} />
        <Stat label="Pension moyenne" value={nf(W.avgPensionGross) + ' € brut'} sub={`par mois · femmes ${nf(W.avgPensionWomen)} €, hommes ${nf(W.avgPensionMen)} €`} />
      </div>

      <div className="spacer" />
      <div className="card">
        <div className="section-title">Qui travaille, qui cherche, qui est à la retraite ? (en millions de personnes)</div>
        <div className="stack-bar" role="img" aria-label="Répartition emploi, chômage, retraite">
          {parts.map((p) => (
            <span key={p.label} style={{ width: (p.value / tot) * 100 + '%', background: p.color }} title={`${p.label} : ${mil(p.value)}`}>
              {nf(p.value / 1e6, 1)}
            </span>
          ))}
        </div>
        <div className="row wrap small" style={{ gap: 18, marginTop: 8 }}>
          {parts.map((p) => (
            <span key={p.label} className="row" style={{ gap: 6 }}>
              <span className="sw" style={{ background: p.color }} aria-hidden />
              {p.label}
            </span>
          ))}
        </div>
        <p className="small" style={{ marginBottom: 0 }}>
          Environ <b>{nf(ratio, 1)} personne en emploi pour 1 retraité</b> (contre environ 4 pour 1 en 1960). Dans un système
          par répartition, ce sont les cotisations des actifs d’aujourd’hui qui paient les pensions d’aujourd’hui : ce ratio est au
          cœur du débat sur les retraites.
        </p>
      </div>

      <div className="spacer" />
      <History k="travail" intro="Chômage, retraites et espérance de vie depuis les années 60." />
      <div className="spacer" />
      <Understand>
        <p>
          <b>Actifs = personnes en emploi + chômeurs.</b> Les étudiants, retraités, parents au foyer ou personnes qui ne cherchent pas
          de travail sont « inactifs ». La France compte {mil(W.activePopulation)} d’actifs, un record : le taux d’activité des 15-64 ans
          ({pctS(W.activityRate)}) est au plus haut depuis cinquante ans, notamment grâce au recul de l’âge de départ en retraite.
        </p>
        <p>
          <b>Chômeur, au sens officiel (BIT)</b> : personne sans aucun travail la semaine de l’enquête, disponible sous 15 jours et qui
          cherche activement. C’est plus restrictif que le nombre d’inscrits à France Travail (plus de 5 millions toutes catégories), qui
          inclut des personnes travaillant un peu. Le taux de chômage est remonté de {pctS(W.unemploymentRateYearBefore)} à{' '}
          {pctS(W.unemploymentRate)} en un an.
        </p>
        <p>
          <b>Retraités</b> : {mil(W.retirees)} de personnes touchent une pension de droit direct (liée à leur propre carrière) ; avec les
          pensions de réversion (versées au conjoint survivant), {mil(W.pensioners)} de personnes perçoivent une pension.
        </p>
      </Understand>
      <Sources list={W.sources} />
    </>
  );
}

/* ───────── 5. Délits & crimes ───────── */
function SecurityScreen() {
  const S = SECURITY;
  const crimes = S.items.filter((i) => i.kind === 'crime');
  const delits = S.items.filter((i) => i.kind !== 'crime');
  return (
    <>
      <div className="grid-3">
        <div className="law-box">
          <div className="law-kind">Contravention</div>
          <div className="small">Infraction la moins grave (excès de vitesse léger, stationnement…). Amende, tribunal de police.</div>
        </div>
        <div className="law-box">
          <div className="law-kind">Délit</div>
          <div className="small">
            Vol, violences, escroquerie, trafic de stupéfiants… Jugé par le <b>tribunal correctionnel</b>, jusqu’à 10 ans de prison.
          </div>
        </div>
        <div className="law-box strong">
          <div className="law-kind">Crime</div>
          <div className="small">
            Meurtre, viol, vol à main armée… Jugé par la <b>cour d’assises</b> ou la cour criminelle départementale ; puni de plus de 10 ans de réclusion, jusqu’à la perpétuité.
          </div>
        </div>
      </div>

      <div className="spacer" />
      <div className="card">
        <div className="section-title">Crimes enregistrés en {S.year}</div>
        <CrimeTable items={crimes} />
      </div>
      <div className="spacer" />
      <div className="card">
        <div className="section-title">Délits enregistrés en {S.year}</div>
        <CrimeTable items={delits} />
      </div>

      <div className="spacer" />
      <History k="securite" intro="Les mêmes infractions, décennie par décennie. Attention aux changements de méthode signalés sous le graphique." />
      <div className="spacer" />
      <Understand>
        <p>
          <b>Ce sont des faits enregistrés</b> par la police et la gendarmerie (plaintes, signalements, interpellations), pas toute la
          délinquance réelle : beaucoup de victimes ne portent pas plainte. Une hausse peut donc venir d’une hausse des faits, mais
          aussi d’une meilleure révélation — c’est le cas des violences sexuelles et intrafamiliales depuis #MeToo et le Grenelle des
          violences conjugales.
        </p>
        <p>
          <b>Pour les stupéfiants</b>, on compte des personnes mises en cause : les chiffres reflètent surtout l’activité des forces de
          l’ordre (plus de contrôles = plus de faits constatés).
        </p>
        <p>
          <b>Tendance 2025</b> : les violences physiques et sexuelles, les escroqueries et le trafic de stupéfiants augmentent ; les vols
          de véhicules, les cambriolages et les vols avec armes reculent ; les homicides sont stables.
        </p>
      </Understand>
      <Sources list={S.sources} />
    </>
  );
}

function CrimeTable({ items }: { items: CrimeStat[] }) {
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Tableau des chiffres">
      <table className="poll-table crime-table">
        <thead>
          <tr>
            <th>Infraction</th>
            <th style={{ textAlign: 'right' }}>Nombre</th>
            <th style={{ textAlign: 'right' }}>Sur un an</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.label}>
              <td>
                <b>{i.label}</b>
                {i.kind === 'mixte' && <span className="tiny"> · crimes et délits</span>}
                {i.note && <div className="tiny">{i.note}</div>}
              </td>
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                <b>{nf(i.value)}</b> <span className="tiny">{i.unit}</span>
              </td>
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                {i.change === null ? (
                  '–'
                ) : i.change === 0 ? (
                  <span className="delta-flat">= stable</span>
                ) : i.change > 0 ? (
                  <span className="delta-down">▲ +{i.change} %</span>
                ) : (
                  <span className="delta-up">▼ −{Math.abs(i.change)} %</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ───────── 6. Immigration ───────── */
function ImmigrationScreen() {
  const I = IMMIGRATION;
  const chg = (v: number) => (v > 0 ? `+${nf(v, 1)} %` : `−${nf(Math.abs(v), 1)} %`) + ' sur un an';
  return (
    <>
      <div className="section-title">Combien de personnes ? ({I.stockLabel})</div>
      <div className="kpi-grid">
        <Stat label="Immigrés" value={mil(I.immigrants)} sub={`${pctS(I.immigrantsPct)} de la population (${pctS(I.immigrantsPct1999)} en 1999)`} />
        <Stat label="Étrangers" value={mil(I.foreigners)} sub={`${pctS(I.foreignersPct)} de la population`} />
        <Stat label="Immigrés devenus Français" value={I.naturalizedShare + ' %'} sub="un immigré sur trois" />
      </div>

      <div className="spacer" />
      <div className="section-title">Les flux de l’{I.flowsLabel}</div>
      <div className="kpi-grid">
        <Stat label="Premiers titres de séjour" value={nf(I.firstPermits)} sub={chg(I.firstPermitsChange)} />
        <Stat label="Demandes d’asile" value={nf(I.asylumApplications)} sub={chg(I.asylumChange)} />
        <Stat label="Éloignements" value={nf(I.removals)} sub={'étrangers en situation irrégulière · ' + chg(I.removalsChange)} />
        <Stat label="Accès à la nationalité" value={nf(I.nationalityAcquisitions)} sub={`dont ${nf(I.naturalizationsByDecree)} naturalisations par décret · ${chg(I.nationalityChange)}`} />
      </div>

      <div className="spacer" />
      <History k="immigration" intro="Part des immigrés, asile et naturalisations depuis les années 60." />
      <div className="spacer" />
      <Understand>
        <p>
          <b>Immigré ≠ étranger.</b> Un <i>immigré</i> est né étranger à l’étranger et vit en France ; il le reste toute sa vie, même
          s’il devient Français (c’est le cas d’un tiers d’entre eux). Un <i>étranger</i> est une personne qui n’a pas la nationalité
          française, qu’elle soit née à l’étranger ou en France (par exemple des enfants d’étrangers nés en France, qui deviennent en général Français à leur majorité).
        </p>
        <p>
          <b>Les titres de séjour</b> sont les autorisations de résider légalement. En 2025, les étudiants restent le premier motif de
          délivrance ; les motifs humanitaires (réfugiés, protection subsidiaire) ont fortement progressé ({nf(I.humanitarianPermits)},
          +65 %). Les autres motifs principaux sont la famille et le travail.
        </p>
        <p>
          <b>Asile</b> : une demande d’asile n’est pas un titre de séjour ; une partie seulement des demandes aboutit à une protection.
          Les <b>éloignements</b> comptent les étrangers en situation irrégulière effectivement renvoyés, bien moins nombreux que les
          obligations de quitter le territoire (OQTF) prononcées.
        </p>
        <p className="small muted">
          Les chiffres de population 2025 sont des estimations provisoires de l’Insee ; les flux 2025 sont ceux publiés par le ministère
          de l’Intérieur (DGEF) en début d’année 2026.
        </p>
      </Understand>
      <Sources list={I.sources} />
    </>
  );
}
