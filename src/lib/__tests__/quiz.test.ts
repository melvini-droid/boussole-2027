import { describe, expect, it } from 'vitest';
import { affinities, aggregate, commitDraft, drawQuestions, startDraft, userPosition, type Profile, type QuizRecord } from '../quiz';
import { QUESTIONS, QUESTION_BY_ID } from '../../data/quizBank';
import { ISSUES } from '../../data/issues';
import type { Candidate } from '../../types';

/** Générateur pseudo-aléatoire reproductible. */
function seeded(seed = 1) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const issueKey = ISSUES[0].key;
const direct = `${issueKey}#0`;
const inverted = QUESTIONS.find((q) => q.issue === issueKey && q.polarity === -1)!;

const quiz = (id: string, answers: QuizRecord['answers']): QuizRecord => ({ id, date: '2026-12-01', answers });

function cand(id: string, issues: Record<string, number>): Candidate {
  return { id, name: id, party: '', partyShort: '', color: '#000', status: 'déclaré', statusNote: '', role: '', bio: '', eco: 0, soc: 0, ecoWhy: '', socWhy: '', issues, proposals: [], statements: [] };
}

describe('banque de questions', () => {
  it('chaque sujet a sa formulation de référence et au moins une variante', () => {
    for (const is of ISSUES) {
      expect(QUESTION_BY_ID[`${is.key}#0`]?.polarity).toBe(1);
      expect(QUESTIONS.filter((q) => q.issue === is.key).length).toBeGreaterThan(1);
    }
  });
});

describe('aggregate', () => {
  it("inverse la réponse d'une formulation à polarité négative", () => {
    const a = aggregate([quiz('1', [{ q: inverted.id, value: 2, important: false }])]);
    expect(a[issueKey].value).toBe(-2);
  });

  it('fait la moyenne pondérée : le quiz le plus récent compte davantage', () => {
    const a = aggregate([quiz('1', [{ q: direct, value: -2, important: false }]), quiz('2', [{ q: direct, value: 2, important: true }])]);
    // poids 0,75 pour l'ancien, 1 pour le récent : (−2×0,75 + 2×1) / 1,75
    expect(a[issueKey].value).toBeCloseTo(0.5 / 1.75, 6);
    expect(a[issueKey].count).toBe(2);
    expect(a[issueKey].important).toBe(true);
  });

  it('« sans avis » ne pèse pas dans la moyenne', () => {
    const a = aggregate([quiz('1', [{ q: direct, value: null, important: false }])]);
    expect(a[issueKey].value).toBeNull();
  });

  it('ignore les questions inconnues (banque modifiée depuis)', () => {
    expect(aggregate([quiz('1', [{ q: 'disparu#9', value: 2, important: false }])])).toEqual({});
  });
});

describe('drawQuestions', () => {
  it('tire n questions sur n sujets différents, sans doublon', () => {
    const qs = drawQuestions({ quizzes: [] }, ISSUES, 10, seeded(3));
    expect(qs).toHaveLength(10);
    const issues = qs.map((q) => QUESTION_BY_ID[q].issue);
    expect(new Set(issues).size).toBe(10);
  });

  it('privilégie les sujets jamais posés', () => {
    const asked = ISSUES.slice(0, 10).map((is) => ({ q: `${is.key}#0`, value: 1, important: false }));
    const qs = drawQuestions({ quizzes: [quiz('1', asked)] }, ISSUES, ISSUES.length - 10, seeded(5));
    const askedKeys = new Set(ISSUES.slice(0, 10).map((is) => is.key));
    expect(qs.every((q) => !askedKeys.has(QUESTION_BY_ID[q].issue))).toBe(true);
  });

  it('change de formulation pour un sujet déjà vu', () => {
    const qs = drawQuestions({ quizzes: [quiz('1', [{ q: direct, value: 1, important: false }])] }, [ISSUES[0]], 1, seeded(7));
    expect(qs[0]).not.toBe(direct);
  });
});

describe('brouillon de quiz', () => {
  it('commitDraft ajoute seulement les questions répondues et retire le brouillon', () => {
    const p: Profile = startDraft({ quizzes: [] }, ISSUES, 10);
    const [q1, q2] = p.draft!.questions;
    p.draft!.answers[q1] = { value: 1, important: false };
    p.draft!.answers[q2] = { value: null, important: true };
    const done = commitDraft(p);
    expect(done.draft).toBeUndefined();
    expect(done.quizzes).toHaveLength(1);
    expect(done.quizzes[0].answers.map((a) => a.q)).toEqual([q1, q2]);
  });

  it("un quiz abandonné sans réponse n'ajoute rien", () => {
    expect(commitDraft(startDraft({ quizzes: [] }, ISSUES, 10)).quizzes).toHaveLength(0);
  });
});

describe('affinities', () => {
  const answers = { [ISSUES[0].key]: { value: 2, important: false }, [ISSUES[1].key]: { value: -2, important: true } };

  it('100 % avec un candidat identique, 0 % avec son opposé exact', () => {
    const same = cand('same', { [ISSUES[0].key]: 2, [ISSUES[1].key]: -2 });
    const opposite = cand('opp', { [ISSUES[0].key]: -2, [ISSUES[1].key]: 2 });
    const [a, b] = affinities(answers, [opposite, same], ISSUES);
    expect(a.candidate.id).toBe('same');
    expect(a.score).toBe(100);
    expect(b.score).toBe(0);
    expect(a.agreements).toHaveLength(2);
    expect(b.disagreements).toHaveLength(2);
  });

  it("ramène vers 50 % un candidat sans position sur une partie des sujets (pas de bonus d'un programme incomplet)", () => {
    const partial = cand('partial', { [ISSUES[0].key]: 2 });
    const [r] = affinities(answers, [partial], ISSUES);
    // seul le sujet non important (poids 1 sur 4) est comparable : 50 + 50 × 1/4
    expect(r.coverage).toBeCloseTo(0.25);
    expect(r.score).toBe(63);
  });

  it('fait compter double les sujets des thèmes prioritaires', () => {
    // Candidat d'accord sur le sujet 0, opposé sur le sujet 1 (important, poids 3) : 25 % sans priorité.
    const mixed = cand('mixed', { [ISSUES[0].key]: 2, [ISSUES[1].key]: 2 });
    expect(affinities(answers, [mixed], ISSUES)[0].score).toBe(25);
    // Thème du sujet 0 prioritaire (poids 2 contre 3) : 40 %.
    const theme = ISSUES[0].theme;
    const other = ISSUES[1].theme === theme ? [] : [theme];
    if (other.length) expect(affinities(answers, [mixed], ISSUES, other)[0].score).toBe(40);
  });
});

describe('userPosition', () => {
  it('reste au centre sans réponse', () => {
    expect(userPosition({}, ISSUES)).toEqual({ eco: 0, soc: 0, reliable: false });
  });

  it('reste dans les bornes −10…+10', () => {
    const all = Object.fromEntries(ISSUES.map((is) => [is.key, { value: 2, important: true }]));
    const p = userPosition(all, ISSUES);
    expect(Math.abs(p.eco)).toBeLessThanOrEqual(10);
    expect(Math.abs(p.soc)).toBeLessThanOrEqual(10);
    expect(p.reliable).toBe(true);
  });
});
