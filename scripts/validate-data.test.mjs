import { describe, expect, it } from 'vitest';
import { checkCandidates, checkNews, checkPolls } from './validate-data.mjs';

const poll = (o = {}) => ({ institute: 'Ifop', fieldEnd: '2026-12-01', results: { A: 30, B: 70 }, ...o });
const duel = (o = {}) => ({ institute: 'Ifop', fieldEnd: '2026-12-01', matchup: ['A', 'B'], results: { A: 48, B: 52 }, ...o });
const polls = (n, o = {}) => ({ source: 'Wikipédia', updatedAt: '2026-12-09', firstRound: Array.from({ length: n }, () => poll()), secondRound: [duel()], ...o });
const NOW = Date.parse('2026-12-09');

describe('checkPolls', () => {
  it('accepte des données plausibles', () => {
    expect(checkPolls(polls(30), polls(30), NOW)).toEqual([]);
  });
  it('rejette une perte massive de sondages par rapport à la veille', () => {
    expect(checkPolls(polls(30), polls(100), NOW).join()).toMatch(/au moins 80/);
  });
  it('rejette des pourcentages ou des totaux aberrants', () => {
    const bad = polls(30);
    bad.firstRound[0] = poll({ results: { A: 250, B: 3 } });
    bad.firstRound[1] = poll({ results: { A: 20, B: 20 } });
    const errors = checkPolls(bad, null, NOW);
    expect(errors.some((e) => /pourcentage invalide/.test(e))).toBe(true);
    expect(errors.some((e) => /total 40/.test(e))).toBe(true);
  });
  it('rejette une date dans le futur ou illisible', () => {
    const bad = polls(30);
    bad.firstRound[0] = poll({ fieldEnd: '2027-06-01' });
    bad.firstRound[1] = poll({ fieldEnd: 'hier' });
    expect(checkPolls(bad, null, NOW)).toHaveLength(2);
  });
  it('rejette un duel de second tour mal formé', () => {
    expect(checkPolls(polls(30, { secondRound: [duel({ matchup: ['A'] })] }), null, NOW).join()).toMatch(/duel invalide/);
  });
});

describe('checkNews', () => {
  const news = (n) => ({ updatedAt: '2026-12-09', items: { a: Array.from({ length: n }, (_, i) => ({ title: 't' + i, url: 'https://x.fr/' + i, date: '2026-12-09' })) } });
  it('accepte un flux normal', () => expect(checkNews(news(10), news(12))).toEqual([]));
  it('rejette un flux soudain presque vide', () => expect(checkNews(news(2), news(12))).toHaveLength(1));
  it('rejette un lien invalide', () => {
    const n = news(3);
    n.items.a[0].url = 'javascript:alert(1)';
    expect(checkNews(n, null).join()).toMatch(/lien invalide/);
  });
});

describe('checkCandidates', () => {
  const cand = (o = {}) => ({ id: 'x', name: 'X', color: '#000', eco: 1, soc: -1, issues: { a: 2 }, ...o });
  it('accepte des positions dans les bornes', () => expect(checkCandidates({ candidates: [cand()] }, { candidates: [cand()] })).toEqual([]));
  it('signale un candidat disparu', () => expect(checkCandidates({ candidates: [] }, { candidates: [cand()] }).join()).toMatch(/disparu/));
  it('rejette un saut brusque d’inflexion et un revirement complet sur un sujet', () => {
    const before = { candidates: [cand({ drift: { eco: 0, soc: 0 }, issues: { a: 1.5 } })] };
    expect(checkCandidates({ candidates: [cand({ drift: { eco: 0.5, soc: 0 }, issues: { a: 1 } })] }, before)).toEqual([]);
    const errors = checkCandidates({ candidates: [cand({ drift: { eco: 1.6, soc: 0 }, issues: { a: -1.5 } })] }, before);
    expect(errors.join()).toMatch(/bouge de 1.6/);
    expect(errors.join()).toMatch(/revirement suspect sur a/);
  });
  it('rejette un déplacement brusque de la position programme', () => {
    const before = { candidates: [cand({ eco: 1 })] };
    expect(checkCandidates({ candidates: [cand({ eco: 2.5 })] }, before)).toEqual([]);
    expect(checkCandidates({ candidates: [cand({ eco: 4 })] }, before).join()).toMatch(/position eco qui bouge de 3.0/);
  });
  it('rejette une inflexion au-delà de ±2 et des positions hors bornes', () => {
    const errors = checkCandidates({ candidates: [cand({ eco: 12, drift: { eco: 3, soc: 0 }, issues: { a: 5 } })] }, null);
    expect(errors).toHaveLength(3);
  });
});
