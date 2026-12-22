import { useEffect, useState } from 'react';
import { EASY_CANDIDATES, EASY_ISSUES } from '../data/easyRead';

/**
 * Option « Lecture facile » : résumés en phrases courtes (data/easyRead.ts) et texte un peu plus grand.
 * Le choix est gardé sur l'appareil ; une classe sur <html> permet d'adapter la mise en page.
 */
const KEY = 'boussole-easy';
const listeners = new Set<(v: boolean) => void>();

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
let current = typeof window !== 'undefined' && read();
if (typeof document !== 'undefined') document.documentElement.classList.toggle('easy', current);

export function setEasyRead(v: boolean) {
  current = v;
  try {
    if (v) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    /* navigation privée : le choix vaut pour la session */
  }
  document.documentElement.classList.toggle('easy', v);
  listeners.forEach((l) => l(v));
}

export function useEasyRead(): [boolean, (v: boolean) => void] {
  const [v, set] = useState(current);
  useEffect(() => {
    listeners.add(set);
    return () => void listeners.delete(set);
  }, []);
  return [v, setEasyRead];
}

/** Résumé d'une idée, en version facile si l'option est active et qu'elle existe. */
export const issueSummary = (i: { key: string; summary: string }, easy: boolean) => (easy && EASY_ISSUES[i.key]) || i.summary;
/** Résumé d'un candidat, même principe. */
export const candidateSummary = (c: { id: string; summary?: string; bio?: string }, easy: boolean) => (easy && EASY_CANDIDATES[c.id]) || c.summary;
