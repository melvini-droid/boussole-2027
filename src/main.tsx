import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
// Polices hébergées avec le site (pas d'appel à Google Fonts : rien ne fuit vers un tiers, et l'affichage est plus rapide).
import './fonts.css';
import './styles.css';
import './details.css';
import './figures.css';
import { registerServiceWorker } from './lib/pwa';
import { ErrorBoundary } from './components/ErrorBoundary';

registerServiceWorker();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary full>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
