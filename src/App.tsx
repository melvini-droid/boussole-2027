import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { formatDate } from './lib/format';
import { hrefFor, type Nav, type Route } from './lib/route';
import { useInstallPrompt, useUpdateAvailable } from './lib/pwa';
import { useTheme } from './lib/theme';

// Chaque onglet est un fichier JS séparé, chargé à la demande : la première page s'affiche
// sans attendre les sondages, les chiffres ou les dossiers des autres onglets.
const PAGES = {
  boussole: () => import('./pages/CompassPage'),
  candidats: () => import('./pages/CandidatesPage'),
  comparer: () => import('./pages/ComparePage'),
  sondages: () => import('./pages/PollsPage'),
  quiz: () => import('./pages/QuizPage'),
  idees: () => import('./pages/IdeasPage'),
  chiffres: () => import('./pages/FiguresPage'),
  methode: () => import('./pages/MethodPage'),
} satisfies Record<Route, () => Promise<{ default: unknown }>>;
const CompassPage = lazy(PAGES.boussole);
const CandidatesPage = lazy(PAGES.candidats);
const ComparePage = lazy(PAGES.comparer);
const PollsPage = lazy(PAGES.sondages);
const QuizPage = lazy(PAGES.quiz);
const IdeasPage = lazy(PAGES.idees);
const FiguresPage = lazy(PAGES.chiffres);
const MethodPage = lazy(PAGES.methode);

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
];

// Premier tour annoncé (cf. context.firstRound dans candidates.json, lu à la compilation).
const ELECTION = new Date(__FIRST_ROUND__ + 'T08:00:00+02:00');

function parseHash(): { route: Route; id?: string } {
  const [, r, id] = window.location.hash.split('/');
  const route = ROUTES.includes(r as Route) ? (r as Route) : 'boussole';
  return { route, id: id ? decodeURIComponent(id) : undefined };
}

/** Jours avant le 1er tour, recalculé chaque minute (l'application peut rester ouverte plusieurs jours). */
function useDaysLeft() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  return Math.max(0, Math.ceil((ELECTION.getTime() - now) / 86400000));
}

export default function App() {
  const [{ route, id }, setLoc] = useState(parseHash);
  const { canInstall, install } = useInstallPrompt();
  const { updateReady, reload } = useUpdateAvailable();
  const { theme, toggle: toggleTheme } = useTheme();
  const days = useDaysLeft();

  useEffect(() => {
    const on = () => {
      setLoc(parseHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  // Une fois la page affichée, on précharge les autres onglets pendant que le navigateur est inactif.
  useEffect(() => {
    const prefetch = () => Object.values(PAGES).forEach((load) => void load().catch(() => undefined));
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    const t = setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(prefetch) : prefetch()), 1500);
    return () => clearTimeout(t);
  }, []);

  const nav: Nav = (r, i) => {
    window.location.hash = hrefFor(r, i).slice(1);
  };

  // L'onglet actif : la page « comparer » fait partie des candidats.
  const activeTab: Route = route === 'comparer' ? 'candidats' : route;

  return (
    <>
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <header className="header">
        <div className="header-inner">
          <a className="brand" href="#/boussole">
            <div>
              Boussole <span className="yr">2027</span>
              <small>Présidentielle · comprendre et se situer</small>
            </div>
          </a>
          {canInstall && (
            <button className="install-btn" onClick={install} title="Installer Boussole 2027 sur cet appareil (fonctionne hors ligne)">
              Installer l'application
            </button>
          )}
          <div className="countdown">
            1ᵉʳ tour dans <b>{days} jours</b>
          </div>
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
            <a key={t.key} href={hrefFor(t.key)} className={'tab' + (activeTab === t.key ? ' active' : '')} aria-current={activeTab === t.key ? 'page' : undefined}>
              {t.label}
            </a>
          ))}
        </nav>
      </header>

      {updateReady && (
        <div className="update-banner" role="status">
          <span>Une nouvelle version de Boussole 2027 est disponible.</span>
          <button className="btn primary" onClick={reload}>
            Recharger
          </button>
        </div>
      )}

      <main className="main" id="contenu" tabIndex={-1}>
        <Suspense fallback={<div className="page-loading" aria-busy="true">Chargement…</div>}>
          {route === 'boussole' && <CompassPage nav={nav} />}
          {route === 'candidats' && <CandidatesPage nav={nav} id={id} />}
          {route === 'comparer' && <ComparePage nav={nav} id={id} />}
          {route === 'sondages' && <PollsPage nav={nav} />}
          {route === 'quiz' && <QuizPage nav={nav} />}
          {route === 'idees' && <IdeasPage nav={nav} id={id} />}
          {route === 'chiffres' && <FiguresPage nav={nav} id={id} />}
          {route === 'methode' && <MethodPage />}
        </Suspense>
      </main>
      <footer className="footer">
        Outil indépendant et non partisan, à but pédagogique. Positions estimées à partir des programmes et déclarations publiques ;
        sondages : {__POLLS_SOURCE__} (mis à jour le {formatDate(__POLLS_UPDATED_AT__)}).{' '}
        <a href="#/methode">Méthode & sources</a>
        <div className="app-version">
          Version {__APP_VERSION__}
          {__APP_COMMIT__ ? ` · ${__APP_COMMIT__}` : ''} · compilée le {formatDate(__APP_BUILD_DATE__)}
        </div>
      </footer>

      {/* Barre d'onglets du bas, sur téléphone */}
      <nav className="bottom-nav" aria-label="Rubriques">
        {TABS.map((t) => (
          <a key={t.key} href={hrefFor(t.key)} className={activeTab === t.key ? 'active' : ''} aria-current={activeTab === t.key ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {t.icon}
            </svg>
            <span>{t.short}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
