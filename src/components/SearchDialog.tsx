import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ISSUES } from '../data/issues';
import { CANDIDATES } from '../lib/data';
import { GLOSSARY } from '../data/glossary';
import { hrefFor } from '../lib/route';
import { Avatar } from './ui';
import type { Candidate } from '../types';

/** Recherche dans tout le site : candidats, idées, mesures des candidats, chiffres clés et rubriques. */

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, ' ')
    .toLowerCase();

type Hit = { kind: string; title: string; sub?: string; href: string; cand?: Candidate; text: string; weight: number };

const FIGURES: [string, string, string][] = [
  ['dette', 'La dette publique', 'dette deficit interets compteur'],
  ['budget', 'Où va l’argent public', 'budget depenses etat retraites sante education defense impots'],
  ['simulateur', 'Simulateur de budget : et si on appliquait ces mesures ?', 'simulateur budget deficit mesures cout chiffrage financement'],
  ['economie', 'PIB et croissance', 'pib croissance economie richesse inflation'],
  ['travail', 'Travail et retraites', 'emploi chomage actifs retraites retraites travail'],
  ['securite', 'Délits et crimes', 'delinquance securite crimes delits police justice'],
  ['immigration', 'Immigration', 'immigration titres sejour asile etrangers'],
];

const PAGES: [string, string, string][] = [
  [hrefFor('boussole'), 'La boussole des candidats', 'boussole carte axes position accueil'],
  [hrefFor('sondages'), 'Sondages', 'sondages intentions vote moyenne second tour instituts'],
  [hrefFor('quiz'), 'Quiz : quel candidat me correspond ?', 'quiz test affinite questionnaire'],
  [hrefFor('quiz', 'devine'), 'Jeu : qui propose ça ?', 'jeu devine deviner mesure programme qui propose'],
  [hrefFor('comparer'), 'Comparer deux candidats', 'comparer comparateur duel'],
  [hrefFor('idees', 'tableau'), 'Qui pense quoi : toutes les positions', 'tableau positions pour contre qui pense quoi'],
  [hrefFor('methode', 'glossaire'), 'Glossaire : les mots de la campagne', 'glossaire definitions lexique vocabulaire mots'],
  [hrefFor('methode'), 'Méthode, sources et confidentialité', 'methode sources confidentialite donnees credits'],
  [hrefFor('voter'), 'Voter : inscription, procuration, dates', 'voter vote inscription listes electorales procuration bureau date limite agenda'],
  [hrefFor('sondages'), 'Simulateur de second tour', 'simulateur second tour duel report voix chances qualification probabilite'],
];

function buildIndex(): Hit[] {
  const hits: Hit[] = [];
  for (const c of CANDIDATES)
    hits.push({ kind: 'Candidat', title: c.name, sub: c.party, href: hrefFor('candidats', c.id), cand: c, text: norm(`${c.name} ${c.party} ${c.partyShort}`), weight: 3 });
  for (const i of ISSUES)
    hits.push({ kind: 'Idée', title: i.title, sub: i.theme, href: hrefFor('idees', i.key), text: norm(`${i.title} ${i.theme} ${i.summary}`), weight: 2 });
  for (const [key, title, words] of FIGURES) hits.push({ kind: 'Chiffres', title, href: hrefFor('chiffres', key), text: norm(`${title} ${words}`), weight: 2 });
  for (const g of GLOSSARY)
    hits.push({ kind: 'Glossaire', title: g.term, sub: g.def, href: hrefFor('methode', 'glossaire,' + g.key), text: norm(`${g.term} ${g.words ?? ''} glossaire definition`), weight: 2 });
  for (const [href, title, words] of PAGES) hits.push({ kind: 'Rubrique', title, href, text: norm(`${title} ${words}`), weight: 1 });
  for (const c of CANDIDATES)
    for (const p of c.proposals)
      hits.push({ kind: 'Mesure', title: p.text, sub: c.name, href: hrefFor('candidats', c.id), cand: c, text: norm(`${p.text} ${p.theme} ${c.name}`), weight: 0 });
  return hits;
}

function search(index: Hit[], q: string): Hit[] {
  const words = norm(q).split(/\s+/).filter((w) => w.length > 1 || /\d/.test(w));
  if (!words.length) return [];
  const scored: { h: Hit; s: number }[] = [];
  for (const h of index) {
    if (!words.every((w) => h.text.includes(w))) continue;
    const title = norm(h.title);
    const s = h.weight * 10 + (title.startsWith(words[0]) ? 8 : 0) + words.filter((w) => title.includes(w)).length * 4;
    scored.push({ h, s });
  }
  scored.sort((a, b) => b.s - a.s);
  // Pas plus de 6 mesures, pour laisser voir les autres résultats.
  let mesures = 0;
  return scored
    .map((x) => x.h)
    .filter((h) => h.kind !== 'Mesure' || ++mesures <= 6)
    .slice(0, 24);
}

const SUGGESTIONS = ['retraite', 'SMIC', 'immigration', 'nucléaire', 'dette', 'Europe'];

export default function SearchDialog({ onClose }: { onClose: () => void }) {
  const index = useMemo(buildIndex, []);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const results = useMemo(() => search(index, q), [index, q]);

  useEffect(() => {
    input.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const go = (href: string) => {
    onClose();
    window.location.hash = href.slice(1);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      go(results[active].href);
    }
  };

  return (
    <div className="search-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="search-dialog" role="dialog" aria-modal="true" aria-label="Rechercher dans le site" onKeyDown={onKey}>
        <div className="search-bar">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input
            ref={input}
            type="search"
            enterKeyHint="go"
            placeholder="Un candidat, une idée, un chiffre…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls="search-results"
            aria-activedescendant={results[active] ? `sr-${active}` : undefined}
            aria-autocomplete="list"
          />
          <button className="search-close" onClick={onClose} aria-label="Fermer la recherche">
            <span aria-hidden="true">Annuler</span>
          </button>
        </div>

        {!q.trim() && (
          <div className="search-empty">
            <div className="small muted">Essayez :</div>
            <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
              {SUGGESTIONS.map((s) => (
                <button key={s} className="chip" onClick={() => setQ(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {q.trim() && results.length === 0 && <p className="search-empty muted">Aucun résultat pour « {q} ».</p>}
        <ul id="search-results" role="listbox" className="search-results" aria-label="Résultats">
          {results.map((h, k) => (
            <li key={k} id={`sr-${k}`} role="option" aria-selected={k === active}>
              <a
                href={h.href}
                className={'search-hit' + (k === active ? ' active' : '')}
                onClick={(e) => {
                  e.preventDefault();
                  go(h.href);
                }}
                onMouseEnter={() => setActive(k)}
              >
                {h.cand ? <Avatar c={h.cand} size={32} /> : <span className="search-kind-icon" aria-hidden="true">{h.kind[0]}</span>}
                <span className="search-hit-text">
                  <span className="search-hit-title">{h.kind === 'Mesure' && h.title.length > 120 ? h.title.slice(0, 117) + '…' : h.title}</span>
                  <span className="search-hit-sub">
                    {h.kind}
                    {h.sub ? ` · ${h.sub}` : ''}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className="search-foot tiny" aria-hidden="true">
          ↑ ↓ pour choisir · Entrée pour ouvrir · Échap pour fermer
        </div>
      </div>
    </div>
  );
}
