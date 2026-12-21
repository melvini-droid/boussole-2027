import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // on propose l'installation via notre propre bouton
    deferred = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

let updateReady = false;
const HOUR = 3600_000;

/**
 * Enregistre le service worker (en production uniquement : en développement, Vite sert les fichiers à la volée).
 * Quand une nouvelle version est publiée, le nouveau service worker prend la main : on propose alors de recharger.
 */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  // Une page déjà contrôlée qui change de service worker = nouvelle version installée.
  // (Le tout premier service worker, lui, ne signale rien : la page est déjà à jour.)
  let controlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (controlled) {
      // Le site est republié plusieurs fois par jour pour les données : on ne propose de recharger que si le code
      // de l'application a changé (version.json). Sinon, les données fraîches arrivent à la prochaine ouverture.
      fetch('./version.json', { cache: 'no-store' })
        .then((r) => (r.ok ? (r.json() as Promise<{ app?: string }>) : null))
        .then((v) => {
          if (!v?.app || v.app !== __APP_VERSION__) {
            updateReady = true;
            notify();
          }
        })
        .catch(() => undefined);
    }
    controlled = true;
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        // L'application installée peut rester ouverte des jours : on vérifie les mises à jour au retour sur l'onglet.
        let lastCheck = Date.now();
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState !== 'visible' || Date.now() - lastCheck < HOUR) return;
          lastCheck = Date.now();
          reg.update().catch(() => undefined);
        });
      })
      .catch(() => {
        /* hors HTTPS ou navigateur incompatible : l'application fonctionne normalement */
      });
  });
}

/** Bandeau « nouvelle version disponible ». */
export function useUpdateAvailable() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return { updateReady, reload: () => window.location.reload() };
}

/** Bouton « Installer l'application » : disponible quand le navigateur le permet. */
export function useInstallPrompt() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  const standalone = typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches;
  return {
    canInstall: !!deferred && !standalone,
    install: async () => {
      if (!deferred) return;
      await deferred.prompt();
      await deferred.userChoice;
      deferred = null;
      notify();
    },
  };
}
