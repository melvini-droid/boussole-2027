import type { Candidate, Issue } from '../types';

/** Réponse : -2 (pas du tout d'accord) … +2 (tout à fait d'accord), null = sans avis. */
export type Answer = { value: number | null; important: boolean };
export type Answers = Record<string, Answer>;

const STORAGE_KEY = 'boussole2027.quiz.v1';

export function loadAnswers(): Answers {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Answers) : {};
  } catch {
    return {};
  }
}

export function saveAnswers(a: Answers) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(a));
  } catch {
    /* stockage indisponible : on garde en mémoire seulement */
  }
}

export function clearAnswers() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/** Position de l'utilisateur sur la boussole, à partir de ses réponses (échelle -10..10). */
export function userPosition(answers: Answers, issues: Issue[]) {
  let eco = 0,
    ecoMax = 0,
    soc = 0,
    socMax = 0;
  for (const is of issues) {
    const a = answers[is.key];
    if (!a || a.value === null) continue;
    const w = a.important ? 2 : 1;
    eco += a.value * is.eco * w;
    ecoMax += 2 * Math.abs(is.eco) * w;
    soc += a.value * is.soc * w;
    socMax += 2 * Math.abs(is.soc) * w;
  }
  return {
    eco: ecoMax ? (eco / ecoMax) * 10 : 0,
    soc: socMax ? (soc / socMax) * 10 : 0,
    reliable: ecoMax > 4 && socMax > 4,
  };
}

export interface Affinity {
  candidate: Candidate;
  score: number; // 0..100
  coverage: number; // part de vos réponses comparables aux positions connues du candidat
  agreements: { key: string; user: number; cand: number }[];
  disagreements: { key: string; user: number; cand: number }[];
  compared: number;
}

/** Affinité = 1 - écart moyen pondéré entre vos réponses et les positions du candidat. */
export function affinities(answers: Answers, candidates: Candidate[], issues: Issue[]): Affinity[] {
  return candidates
    .map((c) => {
      let sum = 0,
        wsum = 0;
      const agreements: Affinity['agreements'] = [];
      const disagreements: Affinity['disagreements'] = [];
      let compared = 0;
      let answeredW = 0;
      for (const is of issues) {
        const a = answers[is.key];
        if (a && a.value !== null) answeredW += a.important ? 3 : 1;
        const cv = c.issues[is.key];
        if (!a || a.value === null || cv === undefined || cv === null) continue;
        const w = a.important ? 3 : 1;
        const gap = Math.abs(a.value - cv); // 0..4
        sum += (1 - gap / 4) * w;
        wsum += w;
        compared++;
        if (gap <= 1 && !(a.value === 0 && cv === 0)) agreements.push({ key: is.key, user: a.value, cand: cv });
        if (gap >= 3) disagreements.push({ key: is.key, user: a.value, cand: cv });
      }
      // Si le candidat n'a pas de position connue sur une partie des sujets, on ramène
      // son score vers 50 % en proportion : pas de bonus pour un programme incomplet.
      const raw = wsum ? sum / wsum : 0.5;
      const coverage = answeredW ? wsum / answeredW : 0;
      return {
        candidate: c,
        score: Math.round((0.5 + (raw - 0.5) * coverage) * 100),
        coverage,
        agreements,
        disagreements,
        compared,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export const ANSWER_LABELS: { value: number; label: string; short: string }[] = [
  { value: -2, label: "Pas du tout d'accord", short: '−−' },
  { value: -1, label: "Plutôt pas d'accord", short: '−' },
  { value: 0, label: 'Neutre', short: '=' },
  { value: 1, label: "Plutôt d'accord", short: '+' },
  { value: 2, label: "Tout à fait d'accord", short: '++' },
];

export function stanceLabel(v: number | undefined) {
  if (v === undefined) return 'Position inconnue';
  if (v >= 1.5) return 'Fortement pour';
  if (v >= 0.5) return 'Plutôt pour';
  if (v > -0.5) return 'Neutre / ambigu';
  if (v > -1.5) return 'Plutôt contre';
  return 'Fortement contre';
}
