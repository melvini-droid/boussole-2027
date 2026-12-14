/**
 * Chances d'accéder au second tour : simulation simple (Monte-Carlo) à partir de la moyenne des sondages.
 *
 * Chaque tirage fait varier le score de chaque candidat autour de sa moyenne, avec une incertitude
 * qui grandit avec son score et avec le temps restant avant le vote (les campagnes bougent : en 2017,
 * à quatre mois du scrutin, l'écart entre sondages et résultats dépassait 5 points pour plusieurs candidats).
 * Un « vent » commun déplace aussi les blocs proches dans le même sens. On compte la part des tirages où
 * chaque candidat finit dans les deux premiers. C'est une estimation indicative, pas une prévision.
 */
export interface ForecastInput {
  id: string;
  mean: number; // moyenne des sondages, en %
  bloc: number; // position sur l'axe économique (−10…+10), pour corréler les candidats proches
}

/** Générateur pseudo-aléatoire déterministe : mêmes chiffres à chaque affichage pour les mêmes données. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number) {
  let u = 0;
  while (u === 0) u = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

/** Incertitude (écart type, en points) d'un candidat à `mean` %, à `days` jours du vote. */
export function sigmaFor(mean: number, days: number) {
  const time = Math.min(2, Math.max(1, Math.sqrt(days / 60)));
  return (1 + 0.2 * mean) * time;
}

export function qualifyChances(cands: ForecastInput[], daysToVote: number, runs = 20000, seed = 2027): Record<string, number> {
  const rand = mulberry32(seed);
  const count: Record<string, number> = Object.fromEntries(cands.map((c) => [c.id, 0]));
  if (cands.length < 2) return Object.fromEntries(cands.map((c) => [c.id, 1]));
  const sig = cands.map((c) => sigmaFor(c.mean, daysToVote));
  for (let r = 0; r < runs; r++) {
    // « Vent » de campagne : favorise un côté de l'échiquier dans ce tirage (corrélation entre candidats proches).
    const wind = gaussian(rand) * 0.35;
    let first = -1,
      second = -1,
      v1 = -Infinity,
      v2 = -Infinity;
    for (let i = 0; i < cands.length; i++) {
      const c = cands[i];
      const v = c.mean * (1 + (wind * c.bloc) / 10) + gaussian(rand) * sig[i];
      if (v > v1) {
        second = first;
        v2 = v1;
        first = i;
        v1 = v;
      } else if (v > v2) {
        second = i;
        v2 = v;
      }
    }
    count[cands[first].id]++;
    count[cands[second].id]++;
  }
  return Object.fromEntries(Object.entries(count).map(([id, n]) => [id, n / runs]));
}

/**
 * Report des voix d'un candidat éliminé entre deux finalistes, par défaut selon la proximité sur la boussole
 * (plus on est proche d'un finaliste, plus ses électeurs le rejoignent). Renvoie la part allant au finaliste A (0…1).
 */
export function defaultTransfer(x: { eco: number; soc: number }, a: { eco: number; soc: number }, b: { eco: number; soc: number }) {
  const da = Math.hypot(x.eco - a.eco, x.soc - a.soc) + 1;
  const db = Math.hypot(x.eco - b.eco, x.soc - b.soc) + 1;
  const wa = 1 / da ** 2;
  const wb = 1 / db ** 2;
  return wa / (wa + wb);
}

export interface RunoffInput {
  aShare: number; // score du finaliste A au 1er tour (%)
  bShare: number;
  others: { share: number; toA: number }[]; // part allant à A parmi ceux qui votent pour un finaliste (0…1)
  abstention: number; // part des électeurs des éliminés qui s'abstiennent ou votent blanc (0…1)
}

/** Résultat du second tour en % des suffrages exprimés. */
export function runoff({ aShare, bShare, others, abstention }: RunoffInput) {
  let a = aShare;
  let b = bShare;
  for (const o of others) {
    const moving = o.share * (1 - abstention);
    a += moving * o.toA;
    b += moving * (1 - o.toA);
  }
  const total = a + b;
  return total > 0 ? { a: (a / total) * 100, b: (b / total) * 100 } : { a: 50, b: 50 };
}
