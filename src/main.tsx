import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
// Polices hébergées avec le site (pas d'appel à Google Fonts : rien ne fuit vers un tiers, et l'affichage est plus rapide).
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/newsreader/opsz.css';
import '@fontsource-variable/newsreader/opsz-italic.css';
import './styles.css';
import './details.css';
import './figures.css';
import { registerServiceWorker } from './lib/pwa';

registerServiceWorker();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
