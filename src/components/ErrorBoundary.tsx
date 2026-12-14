import { Component, type ReactNode } from 'react';

type Props = { children: ReactNode; resetKey?: unknown; full?: boolean };
type State = { error: Error | null; key: unknown };

/**
 * Filet de sécurité : si une page plante (ou ne se charge pas), on affiche un message et un bouton
 * plutôt qu'un écran vide. Changer de page (resetKey) efface l'erreur.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, key: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey !== state.key ? { error: null, key: props.resetKey } : null;
  }

  componentDidCatch(error: Error) {
    console.error(error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    return (
      <div className={'error-screen' + (this.props.full ? ' full' : '')} role="alert">
        <h1 className="page-title">Un problème est survenu</h1>
        <p className="page-sub">
          {offline
            ? 'Vous semblez hors connexion et cette page n’a pas encore été enregistrée sur votre appareil. Réessayez une fois connecté.'
            : 'Cette page n’a pas pu s’afficher. C’est souvent le cas juste après une mise à jour du site : recharger suffit.'}
        </p>
        <div className="row wrap" style={{ gap: 10 }}>
          <button className="btn primary" onClick={() => window.location.reload()}>
            Recharger la page
          </button>
          <a className="btn" href="#/boussole" onClick={() => this.setState({ error: null })}>
            Revenir à l’accueil
          </a>
        </div>
      </div>
    );
  }
}

const RELOAD_KEY = 'boussole-chunk-reload';

/**
 * Chargement d'une page à la demande, avec une deuxième tentative, puis un rechargement complet (une seule fois
 * par quart d'heure) : après une mise à jour, les fichiers de l'ancienne version peuvent ne plus exister.
 */
export function withRetry<T>(load: () => Promise<T>): () => Promise<T> {
  return () =>
    load().catch(
      () =>
        new Promise<T>((resolve, reject) => {
          setTimeout(() => {
            load()
              .then(resolve)
              .catch((err) => {
                let last = 0;
                try {
                  last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
                } catch {
                  /* stockage indisponible */
                }
                if (navigator.onLine !== false && Date.now() - last > 15 * 60_000) {
                  try {
                    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
                  } catch {
                    /* stockage indisponible */
                  }
                  window.location.reload();
                }
                reject(err);
              });
          }, 600);
        }),
    );
}
