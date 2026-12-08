import { useMemo, useState } from 'react';
import { ISSUES, ISSUE_BY_KEY } from '../data/issues';
import { CANDIDATES, ecoLabel, socLabel } from '../lib/data';
import { affinities, ANSWER_LABELS, clearAnswers, loadAnswers, saveAnswers, stanceLabel, userPosition, type Answers } from '../lib/quiz';
import { Avatar } from '../components/ui';
import Compass from '../components/Compass';
import type { Nav } from '../App';

export default function QuizPage({ nav }: { nav: Nav }) {
  const [answers, setAnswers] = useState<Answers>(() => loadAnswers());
  const answeredCount = ISSUES.filter((i) => answers[i.key]).length;
  const [step, setStep] = useState<number>(() => (answeredCount >= ISSUES.length ? ISSUES.length : answeredCount > 0 ? -1 : -1));
  const [showExplain, setShowExplain] = useState(false);

  const update = (a: Answers) => {
    setAnswers(a);
    saveAnswers(a);
  };

  if (step === -1) {
    return (
      <div className="quiz-card">
        <h1 className="page-title">Quel candidat me correspond ?</h1>
        <p className="page-sub">
          {ISSUES.length} affirmations sur les grands sujets de la campagne. Pour chacune, dites si vous êtes d'accord. Vous pouvez
          marquer les sujets qui comptent le plus pour vous : ils pèseront 3 fois plus dans le calcul. Vos réponses restent sur votre
          appareil, rien n'est envoyé.
        </p>
        <div className="card">
          <div className="row wrap" style={{ gap: 10 }}>
            <button className="btn primary" onClick={() => setStep(answeredCount > 0 && answeredCount < ISSUES.length ? answeredCount : 0)}>
              {answeredCount > 0 && answeredCount < ISSUES.length ? `Reprendre (question ${answeredCount + 1})` : 'Commencer le quiz'}
            </button>
            {answeredCount >= ISSUES.length && (
              <button className="btn" onClick={() => setStep(ISSUES.length)}>
                Voir mes résultats
              </button>
            )}
            {answeredCount > 0 && (
              <button
                className="btn"
                onClick={() => {
                  clearAnswers();
                  setAnswers({});
                  setStep(0);
                }}
              >
                Recommencer à zéro
              </button>
            )}
          </div>
          <p className="tiny" style={{ marginBottom: 0, marginTop: 14 }}>
            Ce quiz est un outil d'aide à la réflexion, pas une consigne de vote. Les positions des candidats sont estimées à partir de
            leurs programmes et déclarations publiques et peuvent évoluer.
          </p>
        </div>
      </div>
    );
  }

  if (step >= ISSUES.length) return <Results answers={answers} nav={nav} onRestart={() => setStep(0)} />;

  const issue = ISSUES[step];
  const cur = answers[issue.key];
  const choose = (value: number | null) => {
    update({ ...answers, [issue.key]: { value, important: cur?.important ?? false } });
    setShowExplain(false);
    setTimeout(() => setStep((s) => s + 1), 160);
  };

  return (
    <div className="quiz-card">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <span className="small muted">
          Question {step + 1} / {ISSUES.length} · <b>{issue.theme}</b>
        </span>
        <button className="back" style={{ margin: 0 }} onClick={() => setStep(-1)}>
          Quitter
        </button>
      </div>
      <div className="progress">
        <span style={{ width: `${(step / ISSUES.length) * 100}%` }} />
      </div>
      <div className="card">
        <div className="quiz-statement">{issue.statement}</div>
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
              onChange={(e) => update({ ...answers, [issue.key]: { value: cur?.value ?? null, important: e.target.checked } })}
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
            {issue.summary}
            <div style={{ marginTop: 6 }}>
              <a href={'#/idees/' + issue.key} target="_blank" rel="noreferrer">
                Fiche complète (arguments, précédents) ↗
              </a>
            </div>
          </div>
        )}
      </div>
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
        <button className="btn" disabled={step === 0} onClick={() => setStep(step - 1)}>
          ← Précédent
        </button>
        <button className="btn" disabled={!cur} onClick={() => setStep(step + 1)}>
          Suivant →
        </button>
      </div>
    </div>
  );
}

function Results({ answers, nav, onRestart }: { answers: Answers; nav: Nav; onRestart: () => void }) {
  const ranking = useMemo(() => affinities(answers, CANDIDATES, ISSUES), [answers]);
  const pos = useMemo(() => userPosition(answers, ISSUES), [answers]);
  const [open, setOpen] = useState<string | null>(ranking[0]?.candidate.id ?? null);
  const top = ranking[0];

  return (
    <>
      <h1 className="page-title">Vos résultats</h1>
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
                    return (
                      <>
                        <div className="tiny" style={{ marginBottom: 8 }}>
                          Chaque sujet est une affirmation du quiz : « pour » signifie être d'accord avec elle, « contre » la rejeter.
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
                            <b style={{ color: 'var(--good)' }}>≈ Positions proches :</b>{' '}
                            {close
                              .map(
                                (a) =>
                                  `${ISSUE_BY_KEY[a.key].title} (vous : ${stanceLabel(a.user).toLowerCase()}, ${shortName} : ${stanceLabel(a.cand).toLowerCase()})`,
                              )
                              .join(' · ')}
                          </div>
                        )}
                        {r.disagreements.length > 0 && (
                          <div style={{ marginBottom: 6 }}>
                            <b style={{ color: 'var(--bad)' }}>✗ Vous divergez sur :</b>{' '}
                            {r.disagreements
                              .map(
                                (a) =>
                                  `${ISSUE_BY_KEY[a.key].title} (vous : ${stanceLabel(a.user).toLowerCase()}, ${shortName} : ${stanceLabel(a.cand).toLowerCase()})`,
                              )
                              .join(' · ')}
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
            <button className="btn" onClick={onRestart}>
              Modifier mes réponses
            </button>
            <button className="btn" onClick={() => nav('boussole')}>
              Ouvrir la boussole
            </button>
          </div>
        </div>
      </div>
      <div className="spacer" />
      <div className="card">
        <div className="section-title">Le détail, sujet par sujet</div>
        <div className="table-scroll">
          <table className="poll-table">
            <thead>
              <tr>
                <th>Sujet</th>
                <th>Vous</th>
                {ranking.slice(0, 5).map((r) => (
                  <th key={r.candidate.id} style={{ color: r.candidate.color }}>
                    {r.candidate.name.split(' ').slice(-1)[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ISSUES.map((is) => {
                const a = answers[is.key];
                return (
                  <tr key={is.key}>
                    <td>
                      <a href={'#/idees/' + is.key} onClick={(e) => (e.preventDefault(), nav('idees', is.key))}>
                        {is.title}
                      </a>
                      {a?.important && ' ⭐'}
                    </td>
                    <td>
                      <b>{a?.value === null || !a ? '?' : ANSWER_LABELS.find((l) => l.value === a.value)?.short}</b>
                    </td>
                    {ranking.slice(0, 5).map((r) => {
                      const v = r.candidate.issues[is.key];
                      const sym = v === undefined ? '?' : ANSWER_LABELS.find((l) => l.value === Math.round(v))?.short;
                      const same = a && a.value !== null && v !== undefined && Math.abs(a.value - v) <= 1;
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
          ++ tout à fait d'accord · + plutôt d'accord · = neutre · − plutôt pas d'accord · −− pas du tout d'accord. En vert : vous êtes
          proches.
        </div>
      </div>
    </>
  );
}
