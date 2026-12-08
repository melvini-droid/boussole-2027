import { useEffect, useState } from 'react';
import CompassPage from './pages/CompassPage';
import CandidatesPage from './pages/CandidatesPage';
import PollsPage from './pages/PollsPage';
import QuizPage from './pages/QuizPage';
import IdeasPage from './pages/IdeasPage';
import MethodPage from './pages/MethodPage';
import FiguresPage from './pages/FiguresPage';
import { CONTEXT, formatDate, POLLS } from './lib/data';
import { useInstallPrompt } from './lib/pwa';
import { useTheme } from './lib/theme';

export type Route = 'boussole' | 'candidats' | 'sondages' | 'quiz' | 'idees' | 'chiffres' | 'methode';
export type Nav = (route: Route, id?: string) => void;

const TABS: { key: Route; label: string; icon: string }[] = [
  { key: 'boussole', label: 'Boussole', icon: '🧭' },
  { key: 'candidats', label: 'Candidats', icon: '👤' },
  { key: 'sondages', label: 'Sondages', icon: '📈' },
  { key: 'quiz', label: 'Quiz', icon: '✅' },
  { key: 'idees', label: 'Idées & histoire', icon: '📚' },
  { key: 'chiffres', label: 'La France en chiffres', icon: '📊' },
];

// Premier tour annoncé le 18 avril 2027 (cf. context.firstRound dans candidates.json).
const ELECTION = new Date((CONTEXT?.firstRound ?? '2027-04-18') + 'T08:00:00+02:00');

function parseHash(): { route: Route; id?: string } {
  const [, r, id] = window.location.hash.split('/');
  const route = (['boussole', 'candidats', 'sondages', 'quiz', 'idees', 'chiffres', 'methode'] as Route[]).includes(r as Route) ? (r as Route) : 'boussole';
  return { route, id: id ? decodeURIComponent(id) : undefined };
}

export default function App() {
  const [{ route, id }, setLoc] = useState(parseHash);
  const { canInstall, install } = useInstallPrompt();
  const { theme, toggle: toggleTheme } = useTheme();

  useEffect(() => {
    const on = () => {
      setLoc(parseHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const nav: Nav = (r, i) => {
    window.location.hash = `/${r}${i ? '/' + encodeURIComponent(i) : ''}`;
  };

  const days = Math.max(0, Math.ceil((ELECTION.getTime() - Date.now()) / 86400000));

  return (
    <>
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
        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t.key} className={'tab' + (route === t.key ? ' active' : '')} onClick={() => nav(t.key)}>
              {t.label}
            </button>
          ))}
        </nav>
      </header>
      <main className="main">
        {route === 'boussole' && <CompassPage nav={nav} />}
        {route === 'candidats' && <CandidatesPage nav={nav} id={id} />}
        {route === 'sondages' && <PollsPage nav={nav} />}
        {route === 'quiz' && <QuizPage nav={nav} />}
        {route === 'idees' && <IdeasPage nav={nav} id={id} />}
        {route === 'chiffres' && <FiguresPage nav={nav} id={id} />}
        {route === 'methode' && <MethodPage />}
      </main>
      <footer className="footer">
        Outil indépendant et non partisan, à but pédagogique. Positions estimées à partir des programmes et déclarations publiques ;
        sondages : {POLLS.source} (mis à jour le {formatDate(POLLS.updatedAt)}).{' '}
        <a href="#/methode">Méthode & sources</a>
        <div className="app-version">
          Version {__APP_VERSION__}
          {__APP_COMMIT__ ? ` · ${__APP_COMMIT__}` : ''} · compilée le {formatDate(__APP_BUILD_DATE__)}
        </div>
      </footer>
    </>
  );
}
