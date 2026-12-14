/**
 * Comparer son quiz avec un proche, sans serveur : le lien contient seulement le profil résumé
 * (position sur les deux axes et les 3 candidats les plus proches avec leur affinité), jamais les réponses.
 * Format : #/quiz/duo,<code> où code = base64url de « eco;soc;id1:score1|id2:score2|id3:score3 ».
 */
export interface DuoProfile {
  eco: number;
  soc: number;
  top: { id: string; score: number }[];
}

const toB64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

export function encodeDuo(p: DuoProfile): string {
  return toB64(`${p.eco.toFixed(1)};${p.soc.toFixed(1)};${p.top.map((t) => `${t.id}:${Math.round(t.score)}`).join('|')}`);
}

export function decodeDuo(code: string | undefined, knownIds?: Set<string>): DuoProfile | null {
  if (!code) return null;
  try {
    const [e, s, t] = fromB64(code).split(';');
    const eco = Number(e);
    const soc = Number(s);
    if (!Number.isFinite(eco) || !Number.isFinite(soc) || Math.abs(eco) > 10 || Math.abs(soc) > 10) return null;
    const top = (t ?? '')
      .split('|')
      .map((x) => x.split(':'))
      .map(([id, sc]) => ({ id, score: Math.max(0, Math.min(100, Number(sc))) }))
      .filter((x) => x.id && Number.isFinite(x.score) && (!knownIds || knownIds.has(x.id)))
      .slice(0, 3);
    return { eco, soc, top };
  } catch {
    return null;
  }
}
