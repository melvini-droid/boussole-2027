import { useEffect, useState } from 'react';
import CompassPage from './pages/CompassPage';
import CandidatesPage from './pages/CandidatesPage';
import PollsPage from './pages/PollsPage';
import QuizPage from './pages/QuizPage';
import IdeasPage from './pages/IdeasPage';
import MethodPage from './pages/MethodPage';
import { CONTEXT, formatDate, POLLS } from './lib/data';

export type Route = 'boussole' | 'candidats' | 'sondages' | 'quiz' | 'idees' | 'methode';
export type Nav = (route: Route, id?: string) => void;

const TABS: { key: Route; label: string; icon: string }[] = [
  { key: 'boussole', label: 'Boussole', icon: '🧭' },
  { key: 'candidats', label: 'Candidats', icon: '👤' },
  { key: 'sondages', label: 'Sondages', icon: '📈' },
  { key: 'quiz', label: 'Quiz', icon: '✅' },
  { key: 'idees', label: 'Idées & histoire', icon: '📚' },
];

// Premier tour annoncé le 18 avril 2027 (cf. context.firstRound dans candidates.json).
const ELECTION = new Date((CONTEXT?.firstRound ?? '2027-04-18') + 'T08:00:00+02:00');

function parseHash(): { route: Route; id?: string } {
  const [, r, id] = window.location.hash.split('/');
  const route = (['boussole', 'candidats', 'sondages', 'quiz', 'idees', 'methode'] as Route[]).includes(r as Route) ? (r as Route) : 'boussole';
  return { route, id: id ? decodeURIComponent(id) : undefined };
}

export default function App() {
  const [{ route, id }, setLoc] = useState(parseHash);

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
          <div className="brand" onClick={() => nav('boussole')}>
            <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
              <circle cx="16" cy="16" r="14" fill="var(--accent)" />
              <path d="M16 5l4 11-4 11-4-11z" fill="white" />
              <circle cx="16" cy="16" r="2" fill="var(--accent)" />
            </svg>
            <div>
              Boussole 2027
              <small>Présidentielle · comprendre et se situer</small>
            </div>
          </div>
          <div className="countdown">
            1ᵉʳ tour dans <b>{days} jours</b>
          </div>
        </div>
        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t.key} className={'tab' + (route === t.key ? ' active' : '')} onClick={() => nav(t.key)}>
              <span aria-hidden>{t.icon}</span> {t.label}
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
        {route === 'methode' && <MethodPage />}
      </main>
      <footer className="footer">
        Outil indépendant et non partisan, à but pédagogique. Positions estimées à partir des programmes et déclarations publiques ;
        sondages : {POLLS.source} (mis à jour le {formatDate(POLLS.updatedAt)}).{' '}
        <a href="#/methode">Méthode & sources</a>
      </footer>
    </>
  );
}
