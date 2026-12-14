import { useSyncExternalStore } from 'react';
import type { Candidate } from '../types';

/**
 * Ordre d'affichage des candidats dans les tableaux et sélecteurs : selon les sondages (par défaut)
 * ou alphabétique, pour qui préfère un ordre qui ne met pas les mieux placés en avant.
 * Le choix est gardé sur l'appareil et vaut pour toutes les pages.
 */
export type CandOrder = 'sondages' | 'alpha';

const KEY = 'boussole-order';
const listeners = new Set<() => void>();

export function getOrder(): CandOrder {
  try {
    return localStorage.getItem(KEY) === 'alpha' ? 'alpha' : 'sondages';
  } catch {
    return 'sondages';
  }
}

export function setOrder(o: CandOrder) {
  try {
    if (o === 'alpha') localStorage.setItem(KEY, 'alpha');
    else localStorage.removeItem(KEY);
  } catch {
    /* navigation privée : le choix vaut pour la page */
  }
  listeners.forEach((l) => l());
}

export function useCandOrder(): CandOrder {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getOrder,
    () => 'sondages',
  );
}

/** Clé de tri alphabétique : le nom de famille, sans particule (« de Villepin » → « Villepin », « Le Pen » reste « Le Pen »). */
export const surnameKey = (name: string) =>
  name
    .split(' ')
    .slice(1)
    .join(' ')
    .replace(/^(de |d’|d')/i, '');

export function sortCandidates<T extends Pick<Candidate, 'id' | 'name'>>(list: T[], order: CandOrder, share: Record<string, number>): T[] {
  return [...list].sort((a, b) =>
    order === 'alpha' ? surnameKey(a.name).localeCompare(surnameKey(b.name), 'fr') : (share[b.id] ?? -1) - (share[a.id] ?? -1),
  );
}
