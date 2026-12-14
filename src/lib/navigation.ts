import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isIdeaView, type Route } from './route';

export type Location = { route: Route; id?: string };

/** Page « parente » d'une sous-page (fiche candidat, dossier, comparateur…) : cible du bouton retour de l'en-tête mobile. */
export function parentOf({ route, id }: Location): { route: Route; label: string } | null {
  if (route === 'comparer') return { route: 'candidats', label: 'Candidats' };
  if (route === 'candidats' && id) return { route: 'candidats', label: 'Candidats' };
  if (route === 'idees' && id && !isIdeaView(id)) return { route: 'idees', label: 'Idées' };
  if (route === 'methode' || route === 'voter') return { route: 'boussole', label: 'Accueil' };
  return null;
}

const HEADER_OFFSET = 64;
const newKey = () => Math.random().toString(36).slice(2, 10);
const entryKey = (): string | undefined => (history.state as { k?: string } | null)?.k;

/**
 * Défilement entre les pages :
 * - nouvelle page : haut de page (ou, au sein d'une même rubrique, l'ancre `[data-nav-anchor]` si on est plus bas) ;
 * - retour / avance du navigateur : on retrouve la position où on avait quitté la page.
 * Chaque entrée de l'historique reçoit une clé (history.state) qui indexe la position mémorisée.
 */
export function useScrollMemory(loc: Location) {
  const positions = useRef(new Map<string, number>());
  const current = useRef<string | undefined>(undefined);
  const prev = useRef<Location>(loc);
  const cancel = useRef<() => void>(() => undefined);
  const hadAnchor = useRef(false);

  // Clé de l'entrée courante, et défilement géré par l'application plutôt que par le navigateur.
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (!entryKey()) history.replaceState({ ...(history.state as object | null), k: newKey() }, '');
    current.current = entryKey();
    const onScroll = () => {
      // Entre le changement d'adresse et la mise à jour de la page, l'entrée d'historique ne correspond plus à la page
      // affichée : on n'enregistre rien, pour que le contenu qui rétrécit pendant le chargement n'écrase pas la position.
      if (current.current && current.current === entryKey()) positions.current.set(current.current, window.scrollY);
    };
    // « popstate » part avant « hashchange » (lien interne comme bouton retour) : la page quittée est encore affichée,
    // sa position exacte est notée même si le dernier événement de défilement n'a pas encore été traité.
    const onLeave = () => {
      if (current.current) positions.current.set(current.current, window.scrollY);
      hadAnchor.current = !!document.querySelector('[data-nav-anchor]');
      current.current = undefined;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('popstate', onLeave);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('popstate', onLeave);
    };
  }, []);

  // Avant l'affichage de la nouvelle page, pour qu'elle n'apparaisse jamais à la position de la précédente.
  useLayoutEffect(() => {
    const before = prev.current;
    prev.current = loc;
    const k = entryKey();
    const saved = k ? positions.current.get(k) : undefined;
    if (!k) history.replaceState({ ...(history.state as object | null), k: newKey() }, '');
    current.current = entryKey();
    if (before.route === loc.route && before.id === loc.id) return;
    cancel.current();

    if (saved !== undefined) {
      // Retour arrière : la page est chargée à la demande et peut encore grandir (images, graphiques) après
      // une première remise en place. On réapplique la position tant que la hauteur de la page bouge
      // (jusqu'à 1,5 s, et 400 ms de stabilité), sauf si l'utilisateur fait défiler entre-temps.
      let stopped = false;
      const events = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const;
      const stop = () => {
        stopped = true;
        events.forEach((ev) => window.removeEventListener(ev, stop));
      };
      const started = performance.now();
      let lastHeight = -1;
      let stableSince = performance.now();
      const html = document.documentElement;
      const prevAnchor = html.style.overflowAnchor;
      html.style.overflowAnchor = 'none'; // pas de correction automatique du navigateur pendant la remise en place
      const tryRestore = () => {
        if (stopped) {
          html.style.overflowAnchor = prevAnchor;
          return;
        }
        const now = performance.now();
        const height = html.scrollHeight;
        if (height !== lastHeight) {
          lastHeight = height;
          stableSince = now;
        }
        const target = Math.min(saved, Math.max(0, height - window.innerHeight));
        if (Math.abs(window.scrollY - target) > 1) window.scrollTo({ top: target });
        const reached = height - window.innerHeight >= saved;
        if ((reached && now - stableSince > 400) || now - started > 1500) {
          stop();
          html.style.overflowAnchor = prevAnchor;
        } else requestAnimationFrame(tryRestore);
      };
      events.forEach((ev) => window.addEventListener(ev, stop, { passive: true }));
      cancel.current = () => {
        stop();
        html.style.overflowAnchor = prevAnchor;
      };
      tryRestore();
      return;
    }

    if (before.route === loc.route) {
      // Même rubrique, d'un onglet de page à l'autre (écrans des chiffres, duos du comparateur, vues des idées) :
      // on ne remonte que jusqu'à ces onglets. Depuis une fiche (sans onglets), retour en haut.
      const anchor = hadAnchor.current ? document.querySelector('[data-nav-anchor]') : null;
      const y = anchor ? anchor.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET : 0;
      if (window.scrollY > y) window.scrollTo({ top: Math.max(0, y) });
      return;
    }
    window.scrollTo({ top: 0 });
  }, [loc]);
}

/** En-tête masqué quand on descend dans la page, réaffiché dès qu'on remonte (utilisé sur téléphone). */
export function useHideOnScroll(resetKey: unknown) {
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);
  useEffect(() => {
    last.current = window.scrollY;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        const d = y - last.current;
        if (y < 80) setHidden(false);
        else if (d > 10) setHidden(true);
        else if (d < -10) setHidden(false);
        if (Math.abs(d) > 10 || y < 80) last.current = y;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  // Nouvelle page : l'en-tête réapparaît.
  const [seen, setSeen] = useState(resetKey);
  if (seen !== resetKey) {
    setSeen(resetKey);
    setHidden(false);
  }
  return hidden;
}

/** Clavier virtuel ouvert (téléphone) : on retire la barre du bas pour laisser la place au champ de saisie. */
export function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => {
      const el = document.activeElement;
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
      setOpen(typing && window.innerHeight - vv.height > 150);
    };
    vv.addEventListener('resize', on);
    window.addEventListener('focusout', on);
    return () => {
      vv.removeEventListener('resize', on);
      window.removeEventListener('focusout', on);
    };
  }, []);
  return open;
}
