import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { formatDate } from './lib/format';
import { hrefFor, isIdeaView, type Nav, type Route } from './lib/route';
import { countPageView } from './lib/analytics';
import { parentOf, useHideOnScroll, useKeyboardOpen, useScrollMemory, type Location } from './lib/navigation';
import { useInstallPrompt, useUpdateAvailable } from './lib/pwa';
import { useTheme } from './lib/theme';
import { clockLabels, electionClock } from './lib/electionClock';
import { ErrorBoundary, withRetry } from './components/ErrorBoundary';
import { EasyToggle } from './components/EasyText';

// Chaque onglet est un fichier JS séparé, chargé à la demande : la première page s'affiche
// sans attendre les sondages, les chiffres ou les dossiers des autres onglets.
const PAGES = {
  boussole: withRetry(() => import('./pages/CompassPage')),
  candidats: withRetry(() => import('./pages/CandidatesPage')),
  comparer: withRetry(() => import('./pages/ComparePage')),
  sondages: withRetry(() => import('./pages/PollsPage')),
  quiz: withRetry(() => import('./pages/QuizPage')),
  idees: withRetry(() => import('./pages/IdeasPage')),
  chiffres: withRetry(() => import('./pages/FiguresPage')),
  methode: withRetry(() => import('./pages/MethodPage')),
  voter: withRetry(() => import('./pages/VotePage')),
} satisfies Record<Route, () => Promise<{ default: unknown }>>;
const CompassPage = lazy(PAGES.boussole);
const CandidatesPage = lazy(PAGES.candidats);
const ComparePage = lazy(PAGES.comparer);
const PollsPage = lazy(PAGES.sondages);
const QuizPage = lazy(PAGES.quiz);
const IdeasPage = lazy(PAGES.idees);
const FiguresPage = lazy(PAGES.chiffres);
const MethodPage = lazy(PAGES.methode);
const VotePage = lazy(PAGES.voter);
const SearchDialog = lazy(withRetry(() => import('./components/SearchDialog')));

export type { Nav, Route };

const ROUTES = Object.keys(PAGES) as Route[];

const TABS: { key: Route; label: string; short: string; icon: ReactNode }[] = [
  {
    key: 'boussole',
    label: 'Boussole',
    short: 'Boussole',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M15.5 8.5l-2 5-5 2 2-5z" />
      </>
    ),
  },
  {
    key: 'candidats',
    label: 'Candidats',
    short: 'Candidats',
    icon: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
      </>
    ),
  },
  {
    key: 'sondages',
    label: 'Sondages',
    short: 'Sondages',
    icon: <path d="M3 20h18M4 16l5-6 4 3 7-8" />,
  },
  {
    key: 'idees',
    label: 'Idées & histoire',
    short: 'Idées',
    icon: <path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z" />,
  },
  {
    key: 'chiffres',
    label: 'La France en chiffres',
    short: 'Chiffres',
    icon: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  },
  {
    key: 'quiz',
    label: 'Quiz',
    short: 'Quiz',
    icon: (
      <>
        <rect x="4" y="3" width="16" height="18" />
        <path d="M8 9l2 2 4-4M8 16h8" />
      </>
    ),
  },
];

/** Mode intégration (iframe sur un autre site, adresse avec ?embed) : la page seule, sans en-tête ni barres de navigation. */
const EMBED = new URLSearchParams(window.location.search).has('embed');
if (EMBED) document.documentElement.classList.add('embed');


function parseHash(): Location {
  const [, r, id] = window.location.hash.split('/');
  const route = ROUTES.includes(r as Route) ? (r as Route) : 'boussole';
  return { route, id: id ? decodeURIComponent(id) : undefined };
}

/**
 * Compte à rebours vers le prochain tour (dates de context dans candidates.json, lues à la compilation),
 * recalculé chaque minute : l'application peut rester ouverte plusieurs jours.
 */
function useElectionClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  return clockLabels(electionClock(now, __FIRST_ROUND__, __SECOND_ROUND__ || undefined));
}

export default function App() {
  const [loc, setLoc] = useState(parseHash);
  const { route, id } = loc;
  const { canInstall, install } = useInstallPrompt();
  const { updateReady, reload } = useUpdateAvailable();
  const { theme, toggle: toggleTheme } = useTheme();
  const clock = useElectionClock();
  const headerHidden = useHideOnScroll(route + '/' + (id ?? ''));
  const keyboardOpen = useKeyboardOpen();
  const mainRef = useRef<HTMLElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBtn = useRef<HTMLButtonElement>(null);

  // Recherche : « / » ou Ctrl/⌘ + K, hors des champs de saisie.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const closeSearch = () => {
    setSearchOpen(false);
    searchBtn.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    const on = () => setLoc(parseHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  useScrollMemory(loc);

  // Mesure d'audience anonyme : seule l'adresse de la rubrique est comptée (voir lib/analytics.ts).
  useEffect(() => {
    countPageView('/' + loc.route + (loc.id ? '/' + loc.id : ''));
  }, [loc]);

  // Changement de rubrique (ou liste ↔ fiche) : le focus passe au contenu, pour les lecteurs d'écran et le clavier.
  const lastFocus = useRef(loc);
  useEffect(() => {
    const before = lastFocus.current;
    lastFocus.current = loc;
    const ideaViews = loc.route === 'idees' && (!before.id || isIdeaView(before.id)) && (!loc.id || isIdeaView(loc.id));
    const changed = before.route !== loc.route || (before.id !== loc.id && (loc.route === 'candidats' || (loc.route === 'idees' && !ideaViews)));
    if (changed) mainRef.current?.focus({ preventScroll: true });
  }, [loc]);

  // Une fois la page affichée, on précharge les autres onglets pendant que le navigateur est inactif.
  useEffect(() => {
    const prefetch = () => Object.values(PAGES).forEach((load) => void load().catch(() => undefined));
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    const t = setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(prefetch) : prefetch()), 1500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('kb-open', keyboardOpen);
  }, [keyboardOpen]);

  const nav: Nav = (r, i) => {
    window.location.hash = hrefFor(r, i).slice(1);
  };

  // L'onglet actif : la page « comparer » fait partie des candidats ; « méthode » n'a pas d'onglet.
  const activeTab: Route | undefined = route === 'comparer' ? 'candidats' : route === 'methode' || route === 'voter' ? undefined : route;
  const activeIdx = TABS.findIndex((t) => t.key === activeTab);
  const parent = parentOf(loc);

  // Toucher l'onglet déjà actif : retour à l'accueil de la rubrique depuis une fiche, sinon remontée en haut de page.
  const onTab = (e: MouseEvent, key: Route) => {
    if (key !== activeTab) return;
    e.preventDefault();
    if (route !== key || (id && key !== 'chiffres' && !isIdeaView(id))) nav(key);
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const preload = (key: Route) => void PAGES[key]().catch(() => undefined);

  return (
    <>
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      {EMBED ? (
        <div className="embed-bar">
          <a href={location.origin + location.pathname + location.hash} target="_blank" rel="noreferrer">
            Boussole <span className="yr">2027</span> ↗
          </a>
          <span className="tiny">Comprendre la présidentielle, sans parti pris</span>
        </div>
      ) : (
      <header className={'header' + (headerHidden ? ' is-hidden' : '')}>
        <div className="header-inner">
          {parent && (
            <a className="header-back" href={hrefFor(parent.route)}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 5l-7 7 7 7" />
              </svg>
              {parent.label}
            </a>
          )}
          <a className={'brand' + (parent ? ' has-back' : '')} href="#/boussole" onClick={(e) => onTab(e, 'boussole')}>
            <div>
              Boussole <span className="yr">2027</span>
              <small>Présidentielle · comprendre et se situer</small>
            </div>
          </a>
          {canInstall && (
            <button className="install-btn" onClick={install} title="Installer Boussole 2027 sur cet appareil (fonctionne hors ligne)">
              Installer<span className="install-long"> l'application</span>
            </button>
          )}
          <div className="countdown" role="text" aria-label={clock.aria}>
            <span className="cd-long" aria-hidden="true">
              {clock.long}
              <b>{clock.bold}</b>
            </span>
            <span className="cd-short" aria-hidden="true" title={clock.aria}>
              <b>{clock.short}</b>
            </span>
          </div>
          <button
            ref={searchBtn}
            className="theme-btn search-btn"
            onClick={() => setSearchOpen(true)}
            onPointerEnter={() => void import('./components/SearchDialog')}
            aria-label="Rechercher dans le site"
            title="Rechercher (touche « / » ou Ctrl + K)"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
          </button>
          <EasyToggle className="theme-btn easy-btn" />
          <button
            className="theme-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
          >
            {theme === 'dark' ? (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="4.5" />
                <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
              </svg>
            )}
          </button>
        </div>
        <nav className="tabs" aria-label="Rubriques">
          {TABS.map((t) => (
            <a
              key={t.key}
              href={hrefFor(t.key)}
              className={'tab' + (activeTab === t.key ? ' active' : '')}
              aria-current={activeTab === t.key ? 'page' : undefined}
              onClick={(e) => onTab(e, t.key)}
              onPointerEnter={() => preload(t.key)}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                {t.icon}
              </svg>
              <span className="tab-long">{t.label}</span>
              <span className="tab-short" aria-hidden="true">
                {t.short}
              </span>
            </a>
          ))}
        </nav>
      </header>
      )}

      {updateReady && (
        <div className="update-banner" role="status">
          <span>Une nouvelle version de Boussole 2027 est disponible.</span>
          <button className="btn primary" onClick={reload}>
            Recharger
          </button>
        </div>
      )}

      <main className="main" id="contenu" tabIndex={-1} ref={mainRef}>
        <div className="page-enter" key={route}>
          <ErrorBoundary resetKey={route + '/' + (id ?? '')}>
            <Suspense fallback={<div className="page-loading" aria-busy="true">Chargement…</div>}>
              {route === 'boussole' && <CompassPage nav={nav} />}
              {route === 'candidats' && <CandidatesPage nav={nav} id={id} />}
              {route === 'comparer' && <ComparePage nav={nav} id={id} />}
              {route === 'sondages' && <PollsPage nav={nav} />}
              {route === 'quiz' && <QuizPage nav={nav} id={id} />}
              {route === 'idees' && <IdeasPage nav={nav} id={id} />}
              {route === 'chiffres' && <FiguresPage nav={nav} id={id} />}
              {route === 'methode' && <MethodPage id={id} />}
              {route === 'voter' && <VotePage />}
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>
      {!EMBED && (
      <footer className="footer">
        <nav className="footer-nav" aria-label="Plan du site">
          {TABS.map((t) => (
            <a key={t.key} href={hrefFor(t.key)}>
              {t.label}
            </a>
          ))}
          <a href={hrefFor('comparer')}>Comparateur</a>
          <a href={hrefFor('voter')}>Voter : inscription, procuration</a>
          <a href={hrefFor('methode')}>Méthode & sources</a>
          <a href={hrefFor('methode', 'glossaire')}>Glossaire</a>
          <a href="./feed.xml">Flux RSS</a>
        </nav>
        Outil indépendant et non partisan, à but pédagogique. Positions estimées à partir des programmes et déclarations publiques ;
        sondages : {__POLLS_SOURCE__} (mis à jour le {formatDate(__POLLS_UPDATED_AT__)}).
        <div className="app-version">
          Version {__APP_VERSION__}
          {__APP_COMMIT__ ? ` · ${__APP_COMMIT__}` : ''} · compilée le {formatDate(__APP_BUILD_DATE__)}
        </div>
      </footer>
      )}

      {searchOpen && (
        <Suspense fallback={null}>
          <ErrorBoundary>
            <SearchDialog onClose={closeSearch} />
          </ErrorBoundary>
        </Suspense>
      )}

      {/* Barre d'onglets du bas, sur téléphone */}
      {!EMBED && (
      <nav className="bottom-nav" aria-label="Rubriques" style={{ ['--n' as string]: TABS.length }}>
        {activeIdx >= 0 && <span className="bn-indicator" aria-hidden="true" style={{ transform: `translateX(${activeIdx * 100}%)` }} />}
        {TABS.map((t) => (
          <a
            key={t.key}
            href={hrefFor(t.key)}
            className={activeTab === t.key ? 'active' : ''}
            aria-current={activeTab === t.key ? 'page' : undefined}
            onClick={(e) => onTab(e, t.key)}
            onTouchStart={() => preload(t.key)}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {t.icon}
            </svg>
            <span>{t.short}</span>
          </a>
        ))}
      </nav>
      )}
    </>
  );
}
