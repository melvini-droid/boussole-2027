import { candidateSummary, issueSummary, useEasyRead } from '../lib/easyRead';

/** Résumé d'un candidat, en lecture facile si l'option est active. */
export function CandidateSummary({ c, className, fallbackBio }: { c: { id: string; summary?: string; bio?: string }; className?: string; fallbackBio?: boolean }) {
  const [easy] = useEasyRead();
  const text = candidateSummary(c, easy) ?? (fallbackBio ? c.bio : undefined);
  return text ? <p className={className}>{text}</p> : null;
}

/** Résumé d'une idée (éventuellement coupé à `max` caractères), en lecture facile si l'option est active. */
export function IssueSummary({ i, max }: { i: { key: string; summary: string }; max?: number }) {
  const [easy] = useEasyRead();
  const t = issueSummary(i, easy);
  return <>{max && t.length > max ? t.slice(0, max - 3).replace(/\s\S*$/, '') + '…' : t}</>;
}

/** Bouton « Lecture facile » (en-tête). */
export function EasyToggle({ className }: { className?: string }) {
  const [easy, setEasy] = useEasyRead();
  return (
    <button
      className={className}
      onClick={() => setEasy(!easy)}
      aria-pressed={easy}
      aria-label="Lecture facile : textes simplifiés et plus grands"
      title={easy ? 'Lecture facile activée (cliquer pour revenir aux textes complets)' : 'Lecture facile : textes simplifiés et plus grands'}
    >
      <span aria-hidden="true" style={{ fontWeight: 800, fontSize: 15, letterSpacing: '-0.02em' }}>
        Aa
      </span>
    </button>
  );
}
