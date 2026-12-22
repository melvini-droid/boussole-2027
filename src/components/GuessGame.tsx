import { useMemo, useState } from 'react';
import { CANDIDATES } from '../lib/data';
import { hrefFor, type Nav } from '../lib/route';
import { Avatar } from './ui';
import type { Candidate, Proposal } from '../types';

/**
 * Jeu « Qui propose ça ? » : une mesure de programme, sans le nom de son auteur ; on devine parmi quatre candidats.
 * Fait découvrir les programmes plutôt que les étiquettes. Rien n'est envoyé : seul le meilleur score reste sur l'appareil.
 */
const ROUNDS = 10;
const BEST_KEY = 'boussole-devine-best';

type Round = { p: Proposal; author: Candidate; options: Candidate[] };

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Le nom, le prénom ou le parti de l'auteur dans le texte donnerait la réponse : ces mesures sont écartées. */
function revealsAuthor(p: Proposal, c: Candidate) {
  const t = p.text.toLowerCase();
  const words = [...c.name.split(' ').filter((w) => w.length > 3), c.partyShort].filter(Boolean).map((w) => w.toLowerCase());
  return words.some((w) => t.includes(w));
}

export function buildRounds(n = ROUNDS): Round[] {
  const pool = CANDIDATES.flatMap((c) => c.proposals.filter((p) => !revealsAuthor(p, c)).map((p) => ({ p, author: c })));
  const picked: Round[] = [];
  const usedAuthors = new Map<string, number>();
  for (const item of shuffle(pool)) {
    if (picked.length >= n) break;
    // Pas plus de deux mesures d'un même candidat par partie.
    if ((usedAuthors.get(item.author.id) ?? 0) >= 2) continue;
    usedAuthors.set(item.author.id, (usedAuthors.get(item.author.id) ?? 0) + 1);
    const others = shuffle(CANDIDATES.filter((c) => c.id !== item.author.id)).slice(0, 3);
    picked.push({ ...item, options: shuffle([item.author, ...others]) });
  }
  return picked;
}

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}

export default function GuessGame({ nav }: { nav: Nav }) {
  const [seed, setSeed] = useState(0);
  const rounds = useMemo(() => buildRounds(), [seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readBest);
  const [shared, setShared] = useState<string | null>(null);
  const done = i >= rounds.length;

  const restart = () => {
    setSeed((s) => s + 1);
    setI(0);
    setChoice(null);
    setScore(0);
    setShared(null);
  };
  const answer = (id: string) => {
    if (choice) return;
    setChoice(id);
    if (id === rounds[i].author.id) setScore((s) => s + 1);
  };
  const next = () => {
    const last = i + 1 >= rounds.length;
    if (last && score > best) {
      setBest(score);
      try {
        localStorage.setItem(BEST_KEY, String(score));
      } catch {
        /* stockage indisponible */
      }
    }
    setChoice(null);
    setI(i + 1);
  };
  const share = async () => {
    const url = location.origin + location.pathname + hrefFor('quiz', 'devine');
    const text = `J'ai reconnu ${score} mesures sur ${rounds.length} dans « Qui propose ça ? » sur Boussole 2027. Et toi ?`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Qui propose ça ? · Boussole 2027', text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setShared('Texte copié : il ne reste qu’à le coller.');
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') setShared('Le partage n’est pas disponible sur cet appareil.');
    }
  };

  if (done) {
    const verdict =
      score >= 9 ? 'Vous connaissez les programmes sur le bout des doigts.' : score >= 6 ? 'Belle connaissance des programmes.' : score >= 3 ? 'Certaines mesures surprennent, n’est-ce pas ?' : 'Les programmes réservent des surprises : de quoi les découvrir.';
    return (
      <div className="quiz-card">
        <h1 className="page-title">Qui propose ça ?</h1>
        <div className="card guess-end">
          <div className="guess-score">
            {score} <span>/ {rounds.length}</span>
          </div>
          <p>{verdict}</p>
          {best > 0 && <p className="tiny">Votre meilleur score : {Math.max(best, score)} / {rounds.length}</p>}
          <div className="row wrap" style={{ gap: 10, justifyContent: 'center' }}>
            <button className="btn primary" onClick={restart}>
              Rejouer (nouvelles mesures)
            </button>
            <button className="btn" onClick={share}>
              Défier un proche
            </button>
            <button className="btn" onClick={() => nav('quiz')}>
              Faire le quiz d’affinité
            </button>
          </div>
          {shared && (
            <div className="tiny" role="status" style={{ marginTop: 8 }}>
              {shared}
            </div>
          )}
        </div>
      </div>
    );
  }

  const r = rounds[i];
  const right = choice === r.author.id;
  return (
    <div className="quiz-card">
      <h1 className="page-title guess-h1">Qui propose ça ?</h1>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <span className="small muted">
          Mesure {i + 1} / {rounds.length} · <b>{r.p.theme}</b> · score {score}
        </span>
        <a className="back" style={{ margin: 0 }} href={hrefFor('quiz')}>
          Quitter
        </a>
      </div>
      <div className="progress">
        <span style={{ width: `${(i / rounds.length) * 100}%` }} />
      </div>
      <div className="card">
        <div className="small muted" style={{ marginBottom: 6 }}>
          Quel candidat propose…
        </div>
        <div className="quiz-statement guess-statement">« {r.p.text} »</div>
        <div className="guess-options" role="group" aria-label="Choisissez le candidat">
          {r.options.map((c) => {
            const state = !choice ? '' : c.id === r.author.id ? ' good' : c.id === choice ? ' bad' : ' dim';
            return (
              <button key={c.id} className={'guess-opt' + state} onClick={() => answer(c.id)} disabled={!!choice} aria-pressed={choice === c.id}>
                <Avatar c={c} size={40} />
                <span>
                  <b>{c.name}</b>
                  <span className="tiny">{c.party}</span>
                </span>
              </button>
            );
          })}
        </div>
        {choice && (
          <div className={'notice guess-reveal ' + (right ? 'ok' : 'ko')} role="status" style={{ marginTop: 14 }}>
            <b>{right ? 'Bien vu !' : `Non : c’est ${r.author.name}.`}</b>
            {r.p.why && <div style={{ marginTop: 6 }}>{r.p.why}</div>}
            <div className="row wrap" style={{ gap: 10, marginTop: 10, justifyContent: 'space-between' }}>
              <span className="tiny">
                <a href={hrefFor('candidats', r.author.id)}>Fiche de {r.author.name}</a>
                {r.p.source && (
                  <>
                    {' · '}
                    <a href={r.p.source} target="_blank" rel="noreferrer">
                      source
                    </a>
                  </>
                )}
              </span>
              <button className="btn primary" onClick={next} autoFocus>
                {i + 1 >= rounds.length ? 'Voir mon score' : 'Mesure suivante →'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
