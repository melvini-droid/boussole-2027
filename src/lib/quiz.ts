import type { Candidate, Issue } from '../types';
import { QUESTIONS, QUESTION_BY_ID } from '../data/quizBank';

/**
 * Position sur un sujet : -2 (pas du tout d'accord avec l'affirmation de référence) … +2 (tout à fait d'accord),
 * null = sans avis. Dans le profil, c'est la moyenne de toutes vos réponses sur le sujet.
 */
export type Answer = { value: number | null; important: boolean; count?: number };
export type Answers = Record<string, Answer>;

/** Réponse brute à une question précise (avant prise en compte de sa formulation). */
export type QuestionAnswer = { value: number | null; important: boolean };

export interface QuizRecord {
  id: string;
  date: string;
  answers: ({ q: string } & QuestionAnswer)[];
}

export interface QuizDraft {
  id: string;
  startedAt: string;
  questions: string[];
  answers: Record<string, QuestionAnswer>;
}

export interface Profile {
  quizzes: QuizRecord[];
  draft?: QuizDraft;
  /** Thèmes prioritaires choisis par l'utilisateur (3 au plus) : ils comptent double dans l'affinité. */
  priorities?: string[];
}

export const MAX_PRIORITIES = 3;
/** Poids d'un sujet dont le thème fait partie des priorités. */
const PRIORITY_WEIGHT = 2;

const STORAGE_KEY = 'boussole2027.profile.v2';
const LEGACY_KEY = 'boussole2027.quiz.v1';
/** Poids d'une réponse à chaque nouveau quiz : les avis récents comptent davantage, sans effacer les anciens. */
const DECAY = 0.75;

export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Profile;
    // Reprise des réponses de l'ancien quiz fixe (une réponse par sujet, formulation de référence).
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const old = JSON.parse(legacy) as Record<string, QuestionAnswer>;
      const answers = Object.entries(old)
        .filter(([key]) => QUESTION_BY_ID[`${key}#0`])
        .map(([key, a]) => ({ q: `${key}#0`, value: a.value, important: a.important }));
      const profile: Profile = { quizzes: answers.length ? [{ id: 'v1', date: new Date().toISOString(), answers }] : [] };
      saveProfile(profile);
      localStorage.removeItem(LEGACY_KEY);
      return profile;
    }
  } catch {
    /* stockage indisponible ou illisible : profil vide */
  }
  return { quizzes: [] };
}

export function saveProfile(p: Profile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* stockage indisponible : on garde en mémoire seulement */
  }
}

/** Efface tout : quiz passés, quiz en cours. */
export function forgetProfile() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    /* ignore */
  }
}

/** Positions par sujet, à partir de tous les quiz terminés (ou des `upTo` premiers). */
export function aggregate(quizzes: QuizRecord[], upTo = quizzes.length): Answers {
  const acc: Record<string, { sum: number; w: number; count: number; important: boolean; seen: boolean }> = {};
  const list = quizzes.slice(0, upTo);
  list.forEach((quiz, i) => {
    const w = Math.pow(DECAY, list.length - 1 - i);
    for (const a of quiz.answers) {
      const q = QUESTION_BY_ID[a.q];
      if (!q) continue;
      const cur = (acc[q.issue] ??= { sum: 0, w: 0, count: 0, important: false, seen: false });
      cur.seen = true;
      cur.important = a.important; // le choix le plus récent l'emporte
      if (a.value === null) continue;
      cur.sum += a.value * q.polarity * w;
      cur.w += w;
      cur.count++;
    }
  });
  const out: Answers = {};
  for (const [issue, a] of Object.entries(acc)) {
    out[issue] = { value: a.w ? a.sum / a.w : null, important: a.important, count: a.count };
  }
  return out;
}

/** Le profil consolidé de l'utilisateur (tous ses quiz terminés). */
export function loadAnswers(): Answers {
  return aggregate(loadProfile().quizzes);
}

/**
 * Tire les questions d'un nouveau quiz : d'abord les sujets sur lesquels on vous connaît le moins,
 * avec une formulation que vous n'avez pas encore vue, dans un ordre aléatoire.
 */
export function drawQuestions(profile: Profile, issues: Issue[], n: number, rand: () => number = Math.random): string[] {
  const askedPerIssue: Record<string, number> = {};
  const lastSeen: Record<string, number> = {};
  profile.quizzes.forEach((quiz, i) => {
    for (const a of quiz.answers) {
      const q = QUESTION_BY_ID[a.q];
      if (!q) continue;
      askedPerIssue[q.issue] = (askedPerIssue[q.issue] ?? 0) + 1;
      lastSeen[a.q] = i;
    }
  });
  const priorities = new Set(profile.priorities ?? []);
  const chosenIssues = issues
    // Les sujets des thèmes prioritaires passent devant, à nombre de questions déjà posées égal.
    .map((is) => ({ key: is.key, prio: (askedPerIssue[is.key] ?? 0) + rand() * 0.9 - (priorities.has(is.theme) ? 0.95 : 0) }))
    .sort((a, b) => a.prio - b.prio)
    .slice(0, Math.min(n, issues.length))
    .map((x) => x.key);
  const picked = chosenIssues.map((key) => {
    const variants = QUESTIONS.filter((q) => q.issue === key)
      .map((q) => ({ id: q.id, order: (lastSeen[q.id] ?? -1) + rand() * 0.5 }))
      .sort((a, b) => a.order - b.order);
    return variants[0].id;
  });
  // Mélange (Fisher-Yates)
  for (let i = picked.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [picked[i], picked[j]] = [picked[j], picked[i]];
  }
  return picked;
}

export function startDraft(profile: Profile, issues: Issue[], n: number): Profile {
  const now = new Date().toISOString();
  return {
    ...profile,
    draft: { id: now, startedAt: now, questions: drawQuestions(profile, issues, n), answers: {} },
  };
}

/** Termine le quiz en cours : ses réponses rejoignent le profil. */
export function commitDraft(profile: Profile): Profile {
  const d = profile.draft;
  if (!d) return profile;
  const answers = d.questions.filter((q) => d.answers[q]).map((q) => ({ q, ...d.answers[q] }));
  return {
    quizzes: answers.length ? [...profile.quizzes, { id: d.id, date: new Date().toISOString(), answers }] : profile.quizzes,
    ...(profile.priorities?.length ? { priorities: profile.priorities } : {}),
  };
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
export function affinities(answers: Answers, candidates: Candidate[], issues: Issue[], priorities: string[] = []): Affinity[] {
  const prio = new Set(priorities);
  const weight = (is: Issue, a: Answer) => (a.important ? 3 : 1) * (prio.has(is.theme) ? PRIORITY_WEIGHT : 1);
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
        if (a && a.value !== null) answeredW += weight(is, a);
        const cv = c.issues[is.key];
        if (!a || a.value === null || cv === undefined || cv === null) continue;
        const w = weight(is, a);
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
