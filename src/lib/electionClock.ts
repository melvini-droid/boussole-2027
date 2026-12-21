/**
 * Compte à rebours de l'en-tête : avant le premier tour, puis entre les deux tours, puis après l'élection.
 * Les bureaux de vote ferment à 20 h (heure de Paris) : le jour du vote reste « jour du vote » jusque-là.
 */
export type ClockState =
  | { kind: 'before'; round: 1 | 2; days: number }
  | { kind: 'today'; round: 1 | 2 }
  | { kind: 'after' };

const at = (day: string, hour: string) => new Date(`${day}T${hour}+02:00`).getTime();

export function electionClock(now: number, firstRound: string, secondRound?: string): ClockState {
  const rounds: [1 | 2, string][] = [[1, firstRound]];
  if (secondRound) rounds.push([2, secondRound]);
  for (const [round, day] of rounds) {
    const open = at(day, '08:00:00');
    const close = at(day, '20:00:00');
    if (now < open) return { kind: 'before', round, days: Math.max(1, Math.ceil((open - now) / 86400000)) };
    if (now < close) return { kind: 'today', round };
  }
  return { kind: 'after' };
}

/** Texte de l'en-tête : version longue, version courte (téléphone) et libellé pour les lecteurs d'écran. */
export function clockLabels(s: ClockState): { long: string; short: string; aria: string; bold: string } {
  const tour = (r: 1 | 2) => (r === 1 ? '1ᵉʳ tour' : '2ᵈ tour');
  const tourAria = (r: 1 | 2) => (r === 1 ? 'Premier tour' : 'Second tour');
  if (s.kind === 'before') {
    const d = `${s.days} jour${s.days > 1 ? 's' : ''}`;
    return { long: `${tour(s.round)} dans `, bold: d, short: `J−${s.days}`, aria: `${tourAria(s.round)} dans ${d}` };
  }
  if (s.kind === 'today') return { long: '', bold: `${tour(s.round)} aujourd’hui`, short: 'Jour J', aria: `${tourAria(s.round)} aujourd’hui` };
  return { long: '', bold: 'Résultats', short: 'Résultats', aria: 'Élection terminée : résultats' };
}
