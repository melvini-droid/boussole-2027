import { describe, expect, it } from 'vitest';
import { matchCandidates, parseCsv, parseJson } from './update-results.mjs';

const CANDS = [
  { id: 'marine-le-pen', name: 'Marine Le Pen', status: 'déclaré' },
  { id: 'jean-luc-melenchon', name: 'Jean-Luc Mélenchon', status: 'déclaré' },
  { id: 'edouard-philippe', name: 'Édouard Philippe', status: 'déclaré' },
  { id: 'x', name: 'Personne Pressentie', status: 'pressenti' },
];

describe('résultats du soir de l’élection', () => {
  it('lit le fichier national « large » du ministère (format 2022)', () => {
    const csv = [
      'Inscrits;Votants;% Vot/Ins;Exprimés;% Exp/Ins;Sexe;Nom;Prénom;Voix;% Voix/Ins;% Voix/Exp;Sexe;Nom;Prénom;Voix;% Voix/Ins;% Voix/Exp;Sexe;Nom;Prénom;Voix;% Voix/Ins;% Voix/Exp',
      '48747876;35923707;73,69;35131505;72,07;F;LE PEN;Marine;8133828;16,69;23,15;M;MÉLENCHON;Jean-Luc;7712520;15,82;21,95;M;PHILIPPE;Édouard;9785578;20,07;27,85',
    ].join('\n');
    const p = parseCsv(csv);
    expect(p.turnout).toBe(73.69);
    expect(matchCandidates(p.lines, CANDS)).toEqual({ 'marine-le-pen': 23.15, 'jean-luc-melenchon': 21.95, 'edouard-philippe': 27.85 });
  });
  it('lit un CSV « long », une ligne par candidat', () => {
    const p = parseCsv('Candidat,Pourcentage exprimés\n"Le Pen Marine","31,2"\nMelenchon Jean-Luc,14.1\n');
    expect(matchCandidates(p.lines, CANDS)).toEqual({ 'marine-le-pen': 31.2, 'jean-luc-melenchon': 14.1 });
  });
  it('lit un JSON', () => {
    const p = parseJson({ participation: '74,2', candidats: [{ nom: 'PHILIPPE', prenom: 'Édouard', pourcentage: 25 }, { name: 'Marine Le Pen', pct: '30,5' }] });
    expect(p.turnout).toBe(74.2);
    expect(matchCandidates(p.lines, CANDS)).toEqual({ 'edouard-philippe': 25, 'marine-le-pen': 30.5 });
  });
});
