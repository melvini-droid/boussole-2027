import { lazy, Suspense, useMemo, useState } from 'react';
import { ISSUES, ISSUE_BY_KEY, THEMES } from '../data/issues';
import { QUESTION_BY_ID } from '../data/quizBank';
import { CANDIDATES, CANDIDATE_BY_ID, ecoLabel, fmtScore, formatDate, socLabel } from '../lib/data';
import { decodeDuo, encodeDuo, type DuoProfile } from '../lib/duo';
import {
  affinities,
  aggregate,
  ANSWER_LABELS,
  commitDraft,
  forgetProfile,
  loadProfile,
  MAX_PRIORITIES,
  saveProfile,
  stanceLabel,
  startDraft,
  userPosition,
  type Profile,
} from '../lib/quiz';
import { Avatar } from '../components/ui';
import { shareResult, type ShareOutcome } from '../lib/shareResult';
import { ANALYTICS_ON } from '../lib/analytics';
import Compass from '../components/Compass';
import { hrefFor, type Nav } from '../lib/route';
import { useTitle } from '../lib/useTitle';
import { IssueSummary } from '../components/EasyText';

const LENGTHS = [
  { n: 10, label: 'Court', hint: '≈ 3 min' },
  { n: 16, label: 'Standard', hint: '≈ 5 min' },
  { n: ISSUES.length, label: 'Complet', hint: 'tous les sujets' },
];

type View = 'intro' | 'quiz' | 'results';

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

const DUO_KEY = 'boussole-duo';
const GuessGame = lazy(() => import('../components/GuessGame'));

export default function QuizPage({ nav, id }: { nav: Nav; id?: string }) {
  useTitle(id?.startsWith('duo,') ? 'Comparer nos profils' : id === 'devine' ? 'Qui propose ça ?' : 'Quiz');
  const [profile, setProfile] = useState<Profile>(() => loadProfile());
  const [view, setView] = useState<View>(() => (profile.quizzes.length > 0 && !profile.draft ? 'results' : 'intro'));
  const [step, setStep] = useState(0);
  const [length, setLength] = useState(() => (profile.quizzes.length ? 10 : 16));
  const [showExplain, setShowExplain] = useState(false);

  const update = (p: Profile) => {
    setProfile(p);
    saveProfile(p);
  };
  const forget = () => {
    forgetProfile();
    setProfile({ quizzes: [] });
    setStep(0);
    setView('intro');
  };
  const start = () => {
    update(startDraft(profile, ISSUES, length));
    setStep(0);
    setShowExplain(false);
    setView('quiz');
  };
  const finish = () => {
    update(commitDraft(profile));
    setView('results');
    // Quiz fait depuis le lien d'un proche : on revient à la comparaison.
    let pending: string | null = null;
    try {
      pending = sessionStorage.getItem(DUO_KEY);
      sessionStorage.removeItem(DUO_KEY);
    } catch {
      /* stockage indisponible */
    }
    if (pending) nav('quiz', 'duo,' + pending);
  };

  if (id === 'devine')
    return (
      <Suspense fallback={<div className="page-loading">Chargement…</div>}>
        <GuessGame nav={nav} />
      </Suspense>
    );

  if (id?.startsWith('duo,')) {
    const code = id.slice(4);
    return (
      <DuoView
        friend={decodeDuo(code, new Set(CANDIDATES.map((c) => c.id)))}
        profile={profile}
        onStart={() => {
          try {
            sessionStorage.setItem(DUO_KEY, code);
          } catch {
            /* stockage indisponible */
          }
          start();
          nav('quiz');
        }}
        nav={nav}
      />
    );
  }

  const nbQuizzes = profile.quizzes.length;
  const nbAnswers = profile.quizzes.reduce((s, q) => s + q.answers.filter((a) => a.value !== null).length, 0);
  const draft = profile.draft;

  if (view === 'intro' || (view === 'quiz' && !draft) || (view === 'results' && nbQuizzes === 0)) {
    const draftDone = draft ? draft.questions.filter((q) => draft.answers[q]).length : 0;
    return (
      <div className="quiz-card">
        <h1 className="page-title">Quel candidat me correspond ?</h1>
        <p className="page-sub">
          Des affirmations sur les grands sujets de la campagne. Pour chacune, dites si vous êtes d'accord. Les questions changent à
          chaque quiz, et chaque nouveau quiz affine votre profil : vos réponses précédentes sont gardées.
        </p>
        <PrivacyNote />
        <div className="card">
          {nbQuizzes > 0 && (
            <div className="notice small" style={{ marginBottom: 14 }}>
              Votre profil est construit sur <b>{nbQuizzes} quiz</b> ({plural(nbAnswers, 'réponse')}). Un nouveau quiz pose en priorité des
              questions inédites sur les sujets où l'on vous connaît le moins.
            </div>
          )}
          <details className="priorities-intro" open={!!profile.priorities?.length}>
            <summary className="small">
              <b>Mes priorités</b>{' '}
              <span className="muted">{profile.priorities?.length ? `: ${profile.priorities.join(', ')}` : '(facultatif) : choisir les thèmes qui comptent le plus pour moi'}</span>
            </summary>
            <div style={{ marginTop: 10 }}>
              <PriorityPicker value={profile.priorities ?? []} onChange={(priorities) => update({ ...profile, priorities })} />
            </div>
          </details>
          <div className="small muted" style={{ marginBottom: 8 }}>
            Longueur du quiz
          </div>
          <div className="segmented" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
            {LENGTHS.map((l) => (
              <button key={l.n} className={length === l.n ? 'on' : ''} onClick={() => setLength(l.n)}>
                {l.label} · {l.n} questions <span className="tiny">({l.hint})</span>
              </button>
            ))}
          </div>
          <div className="row wrap" style={{ gap: 10 }}>
            {draft && draftDone > 0 && draftDone < draft.questions.length && (
              <button
                className="btn primary"
                onClick={() => {
                  setStep(draft.questions.findIndex((q) => !draft.answers[q]));
                  setView('quiz');
                }}
              >
                Reprendre le quiz en cours (question {draftDone + 1} / {draft.questions.length})
              </button>
            )}
            <button className={'btn' + (draft && draftDone > 0 ? '' : ' primary')} onClick={start}>
              {nbQuizzes > 0 ? 'Nouveau quiz (nouvelles questions)' : 'Commencer le quiz'}
            </button>
            {nbQuizzes > 0 && (
              <button className="btn" onClick={() => setView('results')}>
                Voir mon profil
              </button>
            )}
          </div>
          {(nbQuizzes > 0 || draft) && (
            <div style={{ marginTop: 14 }}>
              <ForgetButton nbQuizzes={nbQuizzes} onForget={forget} />
            </div>
          )}
          <p className="tiny" style={{ marginBottom: 0, marginTop: 14 }}>
            Ce quiz est un outil d'aide à la réflexion, pas une consigne de vote. Les positions des candidats sont estimées à partir de
            leurs programmes et déclarations publiques et peuvent évoluer.
          </p>
        </div>
        <GuessTeaser />
      </div>
    );
  }

  if (view === 'results' || !draft) {
    return (
      <Results
        profile={profile}
        nav={nav}
        onNewQuiz={() => setView('intro')}
        onForget={forget}
        onPriorities={(priorities) => update({ ...profile, priorities })}
      />
    );
  }

  const total = draft.questions.length;
  const qid = draft.questions[Math.min(step, total - 1)];
  const question = QUESTION_BY_ID[qid];
  const issue = ISSUE_BY_KEY[question.issue];
  const cur = draft.answers[qid];
  const answered = draft.questions.filter((q) => draft.answers[q]).length;
  const setAnswer = (a: { value: number | null; important: boolean }) =>
    update({ ...profile, draft: { ...draft, answers: { ...draft.answers, [qid]: a } } });
  const choose = (value: number | null) => {
    const next: Profile = { ...profile, draft: { ...draft, answers: { ...draft.answers, [qid]: { value, important: cur?.important ?? false } } } };
    setShowExplain(false);
    if (step + 1 >= total) {
      update(commitDraft(next));
      setView('results');
      return;
    }
    update(next);
    setTimeout(() => setStep((s) => s + 1), 160);
  };

  return (
    <div className="quiz-card">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <span className="small muted">
          Question {step + 1} / {total} · <b>{issue.theme}</b>
        </span>
        <button className="back" style={{ margin: 0 }} onClick={() => setView('intro')}>
          Quitter
        </button>
      </div>
      <div className="progress">
        <span style={{ width: `${(step / total) * 100}%` }} />
      </div>
      <div className="card">
        <div className="quiz-statement">{question.statement}</div>
        <div className="answers">
          {ANSWER_LABELS.map((a) => (
            <button key={a.value} className={'answer' + (cur?.value === a.value ? ' on' : '')} onClick={() => choose(a.value)}>
              <span className="sym">{a.short}</span>
              {a.label}
            </button>
          ))}
        </div>
        <div className="row wrap" style={{ justifyContent: 'space-between', marginTop: 16, gap: 10 }}>
          <label className="toggle">
            <input
              type="checkbox"
              checked={cur?.important ?? false}
              onChange={(e) => setAnswer({ value: cur?.value ?? null, important: e.target.checked })}
            />
            ⭐ Ce sujet est important pour moi
          </label>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn" onClick={() => setShowExplain(!showExplain)}>
              {showExplain ? 'Masquer' : "C'est quoi ?"}
            </button>
            <button className="btn" onClick={() => choose(null)}>
              Je ne sais pas
            </button>
          </div>
        </div>
        {showExplain && (
          <div className="notice" style={{ marginTop: 14 }}>
            <IssueSummary i={issue} />
            <div style={{ marginTop: 6 }}>
              <a href={'#/idees/' + issue.key} target="_blank" rel="noreferrer">
                Fiche complète (arguments, précédents) ↗
              </a>
            </div>
          </div>
        )}
      </div>
      <div className="row wrap" style={{ justifyContent: 'space-between', marginTop: 14, gap: 8 }}>
        <button className="btn" disabled={step === 0} onClick={() => setStep(step - 1)}>
          ← Précédent
        </button>
        {answered > 0 && answered < total && (
          <button className="btn" onClick={finish} title="Les réponses déjà données rejoignent votre profil">
            Terminer maintenant ({answered} réponse{answered > 1 ? 's' : ''})
          </button>
        )}
        <button className="btn" disabled={!cur || step + 1 >= total} onClick={() => setStep(step + 1)}>
          Suivant →
        </button>
      </div>
    </div>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="11" width="14" height="10" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

/** Mention de confidentialité : ce que le quiz garde, où, et ce qui peut en sortir. */
function PrivacyNote() {
  return (
    <section className="privacy-note" aria-labelledby="privacy-title">
      <h2 id="privacy-title">
        <LockIcon /> Vos réponses restent privées
      </h2>
      <ul>
        <li>
          Elles sont enregistrées <b>uniquement dans ce navigateur</b>, sur cet appareil : pas de compte, pas de cookie, rien n'est
          envoyé à un serveur. Personne d'autre, y compris l'auteur du site, ne peut les voir.
        </li>
        <li>
          Le bouton « Partager mon résultat » ne fait rien sans vous : il prépare une image et un texte (votre podium et votre profil
          général, sans le détail de vos réponses) que vous choisissez d'envoyer ou non. Le lien partagé mène au quiz vierge.
        </li>
        <li>Sur un appareil partagé, « Oublier mon profil » efface tout. En navigation privée, rien n'est gardé après la fermeture.</li>
        {ANALYTICS_ON && (
          <li>
            Le site compte ses visites de façon anonyme (quelle page est vue, jamais vos réponses).{' '}
            <a href={hrefFor('methode')}>En savoir plus (Méthode & sources)</a>
          </li>
        )}
      </ul>
    </section>
  );
}

/** Effacement en deux temps, pour éviter un clic malheureux. */
function ForgetButton({ nbQuizzes, onForget }: { nbQuizzes: number; onForget: () => void }) {
  const [confirm, setConfirm] = useState(false);
  if (!confirm)
    return (
      <button className="btn" onClick={() => setConfirm(true)}>
        🗑 Oublier mon profil
      </button>
    );
  return (
    <div className="notice small">
      <div style={{ marginBottom: 8 }}>
        Effacer {nbQuizzes > 1 ? `vos ${nbQuizzes} quiz et ` : nbQuizzes === 1 ? 'votre quiz et ' : ''}toutes vos réponses de cet appareil ? Vous repartirez de zéro. C'est
        définitif.
      </div>
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn" style={{ color: 'var(--bad)', fontWeight: 700 }} onClick={onForget}>
          Oui, tout effacer
        </button>
        <button className="btn" onClick={() => setConfirm(false)}>
          Annuler
        </button>
      </div>
    </div>
  );
}

function Results({
  profile,
  nav,
  onNewQuiz,
  onForget,
  onPriorities,
}: {
  profile: Profile;
  nav: Nav;
  onNewQuiz: () => void;
  onForget: () => void;
  onPriorities: (p: string[]) => void;
}) {
  const answers = useMemo(() => aggregate(profile.quizzes), [profile]);
  const ranking = useMemo(() => affinities(answers, CANDIDATES, ISSUES, profile.priorities), [answers, profile.priorities]);
  const pos = useMemo(() => userPosition(answers, ISSUES), [answers]);
  const before = useMemo(
    () => (profile.quizzes.length > 1 ? userPosition(aggregate(profile.quizzes, profile.quizzes.length - 1), ISSUES) : null),
    [profile],
  );
  const [open, setOpen] = useState<string | null>(ranking[0]?.candidate.id ?? null);
  const top = ranking[0];
  const nbQuizzes = profile.quizzes.length;
  const nbAnswers = profile.quizzes.reduce((s, q) => s + q.answers.filter((a) => a.value !== null).length, 0);
  const covered = ISSUES.filter((is) => answers[is.key]?.value != null).length;
  const moved = before ? Math.hypot(pos.eco - before.eco, pos.soc - before.soc) : 0;
  const direction = (d: number, plus: string, minus: string) => (Math.abs(d) < 0.3 ? null : d > 0 ? plus : minus);

  return (
    <>
      <h1 className="page-title">Votre profil</h1>
      <p className="page-sub">
        Votre profil : <b>{ecoLabel(pos.eco).toLowerCase()}</b> sur l'économie, <b>{socLabel(pos.soc).toLowerCase()}</b> sur les
        questions de société.
        {top && (
          <>
            {' '}
            Le candidat le plus proche de vos réponses est <b>{top.candidate.name}</b> ({top.score} % d'affinité).
          </>
        )}
      </p>
      <div className="notice small" style={{ marginBottom: 16 }}>
        Construit sur <b>{nbQuizzes} quiz</b> et {plural(nbAnswers, 'réponse')}, couvrant {plural(covered, 'sujet')} sur {ISSUES.length}. Quand vous avez
        répondu plusieurs fois sur un même sujet, votre position est la moyenne de vos réponses, les plus récentes comptant davantage.
        {before && (
          <div style={{ marginTop: 6 }}>
            {moved < 0.3 ? (
              <>Ce dernier quiz confirme votre position : elle n'a presque pas bougé.</>
            ) : (
              <>
                Ce dernier quiz a déplacé votre position
                {[
                  direction(pos.eco - before.eco, ' vers le libéralisme économique', " vers l'interventionnisme économique"),
                  direction(pos.soc - before.soc, ' vers plus de fermeté sur les questions de société', ' vers plus de progressisme sur les questions de société'),
                ]
                  .filter(Boolean)
                  .join(' et')}
                .
              </>
            )}
          </div>
        )}
        {covered < ISSUES.length && (
          <div style={{ marginTop: 6 }}>
            {ISSUES.length - covered > 1
              ? `Il reste ${ISSUES.length - covered} sujets sans réponse : un nouveau quiz les posera en priorité.`
              : 'Il reste 1 sujet sans réponse : un nouveau quiz le posera en priorité.'}
          </div>
        )}
      </div>
      <GuessTeaser />
      {nbQuizzes > 1 && <ProfileHistory profile={profile} />}
      <details className="card priorities-card" style={{ marginBottom: 16 }} open={!!profile.priorities?.length}>
        <summary className="section-title" style={{ cursor: 'pointer', marginBottom: 0 }}>
          Vos priorités{profile.priorities?.length ? ` : ${profile.priorities.join(', ')}` : ' (facultatif)'}
        </summary>
        <div style={{ marginTop: 12 }}>
          <PriorityPicker value={profile.priorities ?? []} onChange={onPriorities} />
        </div>
      </details>
      <div className="grid-2">
        <div className="card">
          <div className="section-title">Affinité avec chaque candidat</div>
          {ranking.map((r, idx) => (
            <div key={r.candidate.id}>
              <button
                className="result-row"
                style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left', padding: '10px 0' }}
                onClick={() => setOpen(open === r.candidate.id ? null : r.candidate.id)}
              >
                <span className="tiny" style={{ width: 18 }}>
                  {idx + 1}
                </span>
                <Avatar c={r.candidate} size={36} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <b>{r.candidate.name}</b>
                    <b style={{ color: r.candidate.color }}>{r.score} %</b>
                  </div>
                  <div className="bar" style={{ marginTop: 6 }}>
                    <span style={{ width: `${r.score}%`, background: r.candidate.color }} />
                  </div>
                  {r.coverage < 0.7 && (
                    <div className="tiny" style={{ marginTop: 3 }}>
                      Positions connues sur {r.compared} sujets seulement : score moins fiable
                    </div>
                  )}
                </div>
              </button>
              {open === r.candidate.id && (
                <div className="notice small" style={{ marginBottom: 10 }}>
                  {(() => {
                    const shortName = r.candidate.name.split(' ').slice(-1)[0];
                    const bothFor = r.agreements.filter((a) => a.user > 0 && a.cand > 0);
                    const bothAgainst = r.agreements.filter((a) => a.user < 0 && a.cand < 0);
                    const close = r.agreements.filter((a) => !bothFor.includes(a) && !bothAgainst.includes(a));
                    const titles = (list: typeof r.agreements) => list.map((a) => ISSUE_BY_KEY[a.key].title).join(' · ');
                    const both = (a: { key: string; user: number; cand: number }) =>
                      `${ISSUE_BY_KEY[a.key].title} (vous : ${stanceLabel(a.user).toLowerCase()}, ${shortName} : ${stanceLabel(a.cand).toLowerCase()})`;
                    return (
                      <>
                        <div className="tiny" style={{ marginBottom: 8 }}>
                          « Pour » signifie être favorable à la mesure nommée, « contre » s'y opposer.
                        </div>
                        {bothFor.length > 0 && (
                          <div style={{ marginBottom: 6 }}>
                            <b style={{ color: 'var(--good)' }}>✓ Vous êtes tous les deux pour :</b> {titles(bothFor)}
                          </div>
                        )}
                        {bothAgainst.length > 0 && (
                          <div style={{ marginBottom: 6 }}>
                            <b style={{ color: 'var(--good)' }}>✓ Vous êtes tous les deux contre :</b> {titles(bothAgainst)}
                          </div>
                        )}
                        {close.length > 0 && (
                          <div style={{ marginBottom: 6 }}>
                            <b style={{ color: 'var(--good)' }}>≈ Positions proches :</b> {close.map(both).join(' · ')}
                          </div>
                        )}
                        {r.disagreements.length > 0 && (
                          <div style={{ marginBottom: 6 }}>
                            <b style={{ color: 'var(--bad)' }}>✗ Vous divergez sur :</b> {r.disagreements.map(both).join(' · ')}
                          </div>
                        )}
                      </>
                    );
                  })()}
                  <a href={'#/candidats/' + r.candidate.id} onClick={(e) => (e.preventDefault(), nav('candidats', r.candidate.id))}>
                    Voir la fiche de {r.candidate.name} →
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="card" style={{ alignSelf: 'start' }}>
          <div className="section-title">Vous sur la boussole</div>
          <Compass candidates={CANDIDATES} withDrift user={pos} compact />
          {!pos.reliable && <div className="tiny">Peu de réponses sur l'un des axes : position indicative.</div>}
          <div className="row wrap" style={{ gap: 8, marginTop: 12 }}>
            <button className="btn primary" onClick={onNewQuiz}>
              Refaire un quiz (nouvelles questions)
            </button>
            <button className="btn" onClick={() => nav('boussole')}>
              Ouvrir la boussole
            </button>
            <ShareButton
              top={ranking.slice(0, 3).map((r) => ({ name: r.candidate.name, score: r.score, color: r.candidate.color }))}
              eco={ecoLabel(pos.eco)}
              soc={socLabel(pos.soc)}
            />
            <DuoButton profile={{ eco: pos.eco, soc: pos.soc, top: ranking.slice(0, 3).map((r) => ({ id: r.candidate.id, score: r.score })) }} />
          </div>
          <p className="tiny privacy-hint">
            <LockIcon /> Votre profil n'est enregistré que dans ce navigateur. Le partage n'envoie que votre podium et votre profil
            général, seulement si vous le décidez.
          </p>
          <div style={{ marginTop: 12 }}>
            <ForgetButton nbQuizzes={nbQuizzes} onForget={onForget} />
          </div>
        </div>
      </div>
      <div className="spacer" />
      <div className="card">
        <div className="section-title">Le détail, sujet par sujet</div>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Détail de vos réponses, sujet par sujet">
          <table className="poll-table">
            <thead>
              <tr>
                <th>Sujet</th>
                <th>Vous</th>
                {ranking.slice(0, 5).map((r) => (
                  <th key={r.candidate.id}>
                    <span className="th-dot" style={{ background: r.candidate.color }} aria-hidden="true" />
                    {r.candidate.name.split(' ').slice(-1)[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ISSUES.map((is) => {
                const a = answers[is.key];
                const known = a && a.value !== null;
                return (
                  <tr key={is.key}>
                    <td>
                      <a href={'#/idees/' + is.key} onClick={(e) => (e.preventDefault(), nav('idees', is.key))}>
                        {is.title}
                      </a>
                      {a?.important && ' ⭐'}
                    </td>
                    <td title={known && a.count ? `${a.count} réponse${a.count > 1 ? 's' : ''} sur ce sujet` : undefined}>
                      <b>{known ? ANSWER_LABELS.find((l) => l.value === Math.round(a.value!))?.short : '?'}</b>
                      {known && (a.count ?? 0) > 1 && <span className="tiny"> ×{a.count}</span>}
                    </td>
                    {ranking.slice(0, 5).map((r) => {
                      const v = r.candidate.issues[is.key];
                      const sym = v === undefined ? '?' : ANSWER_LABELS.find((l) => l.value === Math.round(v))?.short;
                      const same = known && v !== undefined && Math.abs(a.value! - v) <= 1;
                      return (
                        <td key={r.candidate.id} style={{ color: same ? 'var(--good)' : 'var(--text-2)', fontWeight: same ? 700 : 400 }}>
                          {sym}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="tiny" style={{ marginTop: 8 }}>
          Positions sur la mesure nommée : ++ tout à fait pour · + plutôt pour · = neutre · − plutôt contre · −− tout à fait contre. ×N :
          nombre de vos réponses sur ce sujet. En vert : vous êtes proches.
        </div>
      </div>
      <div className="spacer" />
      <div className="card">
        <div className="section-title">Pourquoi ils répondent ça</div>
        <p className="small muted" style={{ marginTop: 0 }}>
          Pour chaque sujet : votre réponse, la position de chaque candidat et la mesure concrète qui la fonde.
        </p>
        {ISSUES.map((is) => {
          const a = answers[is.key];
          const mine = a && a.value !== null ? ANSWER_LABELS.find((l) => l.value === Math.round(a.value!))?.label : 'pas de réponse';
          return (
            <details key={is.key} className="why">
              <summary>
                <span className="why-title">{is.title}</span>
                <span className="tiny">Vous : {mine?.toLowerCase()}</span>
              </summary>
              <WhyList issueKey={is.key} userValue={a?.value ?? null} />
            </details>
          );
        })}
      </div>
    </>
  );
}

/** Position de chaque candidat sur un sujet, avec sa mesure concrète, du plus proche au plus éloigné de vous. */
function WhyList({ issueKey, userValue }: { issueKey: string; userValue: number | null }) {
  const list = CANDIDATES.filter((c) => c.issues[issueKey] !== undefined).sort((x, y) =>
    userValue === null ? y.issues[issueKey] - x.issues[issueKey] : Math.abs(x.issues[issueKey] - userValue) - Math.abs(y.issues[issueKey] - userValue),
  );
  return (
    <ul className="why-list">
      {list.map((c) => {
        const v = c.issues[issueKey];
        const measure = c.proposals.find((p) => p.issue === issueKey);
        const close = userValue !== null && Math.abs(v - userValue) <= 1;
        return (
          <li key={c.id}>
            <Avatar c={c} size={26} />
            <div>
              <div className="small">
                <a href={hrefFor('candidats', c.id)}>{c.name}</a> · <span style={{ color: close ? 'var(--good)' : undefined, fontWeight: close ? 700 : 400 }}>{stanceLabel(v).toLowerCase()}</span>
              </div>
              {measure ? <div className="why-measure">{measure.text}</div> : <div className="tiny">Pas de mesure précise sur ce sujet : position déduite de ses déclarations et de sa ligne générale.</div>}
            </div>
          </li>
        );
      })}
      <li className="why-more">
        <a href={hrefFor('idees', issueKey)}>Le dossier complet : enjeux, coût, précédents →</a>
      </li>
    </ul>
  );
}

/** Évolution du profil d'un quiz à l'autre : position sur les deux axes et candidat le plus proche après chaque quiz. */
function ProfileHistory({ profile }: { profile: Profile }) {
  const steps = useMemo(
    () =>
      profile.quizzes.map((q, i) => {
        const a = aggregate(profile.quizzes, i + 1);
        const pos = userPosition(a, ISSUES);
        const best = affinities(a, CANDIDATES, ISSUES)[0];
        return { id: q.id, date: q.date, pos, best };
      }),
    [profile],
  );
  return (
    <details className="card profile-history" style={{ marginBottom: 16 }}>
      <summary className="section-title" style={{ cursor: 'pointer', marginBottom: 0 }}>
        Évolution de votre profil ({steps.length} quiz)
      </summary>
      <div className="table-scroll" style={{ marginTop: 12 }} tabIndex={0} role="region" aria-label="Évolution de votre profil">
        <table className="poll-table">
          <thead>
            <tr>
              <th scope="col">Après le quiz</th>
              <th scope="col">Économie</th>
              <th scope="col">Société</th>
              <th scope="col">Candidat le plus proche</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((st, i) => (
              <tr key={st.id}>
                <td>
                  n° {i + 1} <span className="tiny">· {formatDate(st.date)}</span>
                </td>
                <td>
                  {fmtScore(st.pos.eco)} <span className="tiny">{ecoLabel(st.pos.eco).toLowerCase()}</span>
                </td>
                <td>
                  {fmtScore(st.pos.soc)} <span className="tiny">{socLabel(st.pos.soc).toLowerCase()}</span>
                </td>
                <td>{st.best ? `${st.best.candidate.name} (${st.best.score} %)` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="tiny" style={{ marginBottom: 0 }}>
        Chaque ligne recalcule votre profil avec les quiz faits jusque-là. Rien de tout cela ne quitte cet appareil.
      </p>
    </details>
  );
}

/** Choix de 3 thèmes prioritaires au plus : leurs sujets comptent double dans l'affinité et sont posés en premier. */
function PriorityPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const full = value.length >= MAX_PRIORITIES;
  const toggle = (t: string) => onChange(value.includes(t) ? value.filter((x) => x !== t) : full ? value : [...value, t]);
  return (
    <fieldset className="priority-picker">
      <legend className="small muted">
        Ce qui compte le plus pour vous <span className="tiny">(facultatif, {MAX_PRIORITIES} au plus : ces thèmes comptent double)</span>
      </legend>
      <div className="row wrap" style={{ gap: 6 }}>
        {THEMES.map((t) => {
          const on = value.includes(t);
          return (
            <button key={t} type="button" className={'chip' + (on ? ' on' : '')} aria-pressed={on} disabled={!on && full} onClick={() => toggle(t)}>
              {t}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Lien vers le jeu « Qui propose ça ? », sur l'accueil du quiz et sur l'écran du profil. */
function GuessTeaser() {
  return (
    <a className="card guess-teaser" href={hrefFor('quiz', 'devine')}>
      <span className="guess-teaser-icon" aria-hidden="true">?</span>
      <span>
        <b>Jeu : qui propose ça ?</b>
        <span className="small muted"> Une mesure, quatre candidats : saurez-vous reconnaître l'auteur ? 10 mesures, 2 minutes.</span>
      </span>
    </a>
  );
}

const SHARE_MESSAGES: Partial<Record<ShareOutcome, string>> = {
  copied: 'Texte copié et image téléchargée : il ne reste qu’à les coller où vous voulez.',
  downloaded: 'Image téléchargée.',
  failed: 'Le partage n’est pas disponible sur cet appareil.',
};

/** Partager son top 3 : image + texte avec le lien du quiz (rien n'est envoyé sans action de l'utilisateur). */
function ShareButton(props: { top: { name: string; score: number; color: string }[]; eco: string; soc: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!props.top.length) return null;
  return (
    <>
      <button
        className="btn"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMsg(null);
          const r = await shareResult(props);
          setBusy(false);
          setMsg(SHARE_MESSAGES[r] ?? null);
        }}
      >
        {busy ? 'Préparation…' : 'Partager mon résultat'}
      </button>
      {msg && (
        <div className="tiny" role="status" style={{ flexBasis: '100%' }}>
          {msg}
        </div>
      )}
    </>
  );
}

/** Lien pour qu'un proche compare son profil au vôtre (contient seulement le profil résumé, pas les réponses). */
function DuoButton({ profile }: { profile: DuoProfile }) {
  const [copied, setCopied] = useState(false);
  const url = location.origin + location.pathname + hrefFor('quiz', 'duo,' + encodeDuo(profile));
  const share = async () => {
    const text = 'Fais le quiz Boussole 2027 et compare ton profil politique au mien (seul mon profil général est dans le lien, pas mes réponses) :';
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Comparons nos profils · Boussole 2027', text, url });
        return;
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Copiez ce lien :', url);
    }
  };
  return (
    <button className="btn" onClick={share} title="Le lien contient votre position sur les deux axes et votre podium, jamais vos réponses">
      {copied ? 'Lien copié ✓' : 'Me comparer à un proche'}
    </button>
  );
}

/** Comparaison avec le profil d'un proche reçu par lien. */
function DuoView({ friend, profile, onStart, nav }: { friend: DuoProfile | null; profile: Profile; onStart: () => void; nav: Nav }) {
  const answers = useMemo(() => aggregate(profile.quizzes), [profile]);
  const mine = useMemo(() => {
    if (!profile.quizzes.length) return null;
    const pos = userPosition(answers, ISSUES);
    const top = affinities(answers, CANDIDATES, ISSUES)
      .slice(0, 3)
      .map((r) => ({ id: r.candidate.id, score: r.score }));
    return { eco: pos.eco, soc: pos.soc, top };
  }, [answers, profile.quizzes.length]);

  if (!friend)
    return (
      <div className="quiz-card">
        <h1 className="page-title">Lien de comparaison illisible</h1>
        <p className="page-sub">Ce lien semble incomplet. Demandez à votre proche de vous le renvoyer, ou faites le quiz de votre côté.</p>
        <button className="btn primary" onClick={() => nav('quiz')}>
          Aller au quiz
        </button>
      </div>
    );

  const dist = mine ? Math.hypot(mine.eco - friend.eco, mine.soc - friend.soc) : 0;
  const closeness = dist < 2.5 ? 'très proches' : dist < 5 ? 'assez proches' : dist < 9 ? 'plutôt éloignés' : 'aux antipodes';
  const shared = mine ? mine.top.filter((t) => friend.top.some((f) => f.id === t.id)).map((t) => CANDIDATE_BY_ID[t.id]?.name) : [];
  const Podium = ({ p, title }: { p: DuoProfile; title: string }) => (
    <div className="duo-col">
      <div className="section-title">{title}</div>
      <p className="small" style={{ marginTop: 0 }}>
        <b>{ecoLabel(p.eco)}</b> sur l'économie, <b>{socLabel(p.soc).toLowerCase()}</b> sur la société.
      </p>
      <ol className="duo-top">
        {p.top.map((t) => {
          const c = CANDIDATE_BY_ID[t.id];
          return c ? (
            <li key={t.id}>
              <Avatar c={c} size={28} />
              <a href={hrefFor('candidats', c.id)}>{c.name}</a>
              <span className="muted">{t.score} %</span>
            </li>
          ) : null;
        })}
      </ol>
    </div>
  );

  return (
    <>
      <h1 className="page-title">{mine ? 'Vos deux profils' : 'Le profil de votre proche'}</h1>
      <p className="page-sub">
        {mine ? (
          <>
            Sur la boussole, vous êtes <b>{closeness}</b>.
            {shared.length > 0 ? <> Candidat{shared.length > 1 ? 's' : ''} en commun dans vos podiums : <b>{shared.join(', ')}</b>.</> : ' Vos podiums n’ont aucun candidat en commun.'}
          </>
        ) : (
          'Faites le quiz pour voir où vous vous situez par rapport à votre proche. Vos réponses restent sur votre appareil.'
        )}
      </p>
      <div className="grid-2">
        <div className="card">
          <Compass candidates={CANDIDATES} withDrift user={mine} friend={{ eco: friend.eco, soc: friend.soc, label: 'Proche' }} compact />
        </div>
        <div className="card">
          <div className="duo-cols">
            {mine && <Podium p={mine} title="Vous" />}
            <Podium p={friend} title="Votre proche" />
          </div>
          <div className="row wrap" style={{ gap: 8, marginTop: 14 }}>
            {mine ? (
              <button className="btn" onClick={() => nav('quiz')}>
                Voir mon profil détaillé
              </button>
            ) : (
              <button className="btn primary" onClick={onStart}>
                Faire le quiz (≈ 5 min)
              </button>
            )}
          </div>
          <p className="tiny" style={{ marginBottom: 0 }}>
            Le lien ne contient que la position de votre proche sur les deux axes et ses trois candidats les plus proches, jamais ses
            réponses.
          </p>
        </div>
      </div>
    </>
  );
}
