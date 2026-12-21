import candidatesJson from '../data/candidates.json';
import photosJson from '../data/photos.json';
import type { Candidate } from '../types';

/** Tous les profils suivis, y compris les personnalités non déclarées (non affichées). */
export const ALL_CANDIDATES = (candidatesJson as unknown as { candidates: Candidate[] }).candidates;
/** Seuls les candidats officiellement déclarés sont affichés dans l'application. */
export const CANDIDATES = ALL_CANDIDATES.filter((c) => c.status === 'déclaré');
export interface RaceContext {
  summary: string;
  updatedAt: string;
  firstRound?: string;
  secondRound?: string;
  sponsorshipDeadline?: string;
  events?: { date: string; text: string; url?: string }[];
  upcoming?: { date: string; event: string; source?: string }[];
  sources?: string[];
  /**
   * Résultats officiels, à remplir le soir du vote (le plus récent en dernier) : scores en % des suffrages exprimés,
   * par identifiant de candidat. `final: false` = estimations ou résultats partiels.
   */
  results?: ElectionResult[];
}
export interface ElectionResult {
  round: 1 | 2;
  date: string;
  final: boolean;
  /** Ex. « Estimation Ipsos à 20 h », « Ministère de l'Intérieur, 98 % des bulletins dépouillés ». */
  label: string;
  source?: string;
  turnout?: number;
  scores: Record<string, number>;
}
export const CONTEXT = (candidatesJson as unknown as { context?: RaceContext }).context;

export const CANDIDATE_BY_ID: Record<string, Candidate> = Object.fromEntries(CANDIDATES.map((c) => [c.id, c]));

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');

const BY_NORM_NAME: Record<string, Candidate> = Object.fromEntries(CANDIDATES.map((c) => [norm(c.name), c]));

/** Retrouve un candidat à partir d'un nom écrit dans un sondage (accents / tirets tolérés). */
export function candidateByName(name: string): Candidate | undefined {
  const n = norm(name);
  if (BY_NORM_NAME[n]) return BY_NORM_NAME[n];
  // nom de famille seul
  return CANDIDATES.find((c) => n.endsWith(norm(c.name.split(' ').slice(-1)[0])) && n.length > 3);
}

const FALLBACK_COLORS = ['#8b8f98', '#a1887f', '#90a4ae', '#b39ddb', '#80cbc4', '#ffab91', '#c5e1a5'];
/** Couleur de texte lisible sur un fond de la couleur donnée (blanc ou encre, selon la luminance). */
export function textOn(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '#fff';
  const n = parseInt(m[1], 16);
  const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  // Contraste avec le blanc (1.05 / (L + 0.05)) contre contraste avec l'encre #16130f (L + 0.05) / 0.057.
  return 1.05 / (L + 0.05) >= (L + 0.05) / 0.057 ? '#fff' : '#16130f';
}

export function colorFor(name: string): string {
  const c = candidateByName(name);
  if (c) return c.color;
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return FALLBACK_COLORS[h % FALLBACK_COLORS.length];
}

export interface PhotoCredit {
  file: string;
  author: string;
  license: string;
  licenseUrl?: string;
  source: string;
  /** Miniature WebP (scripts/make-thumbs.py), bien plus légère : c'est elle qu'on affiche. */
  thumb?: string;
}
/** Portraits sous licence libre (Wikimedia Commons), récupérés par scripts/fetch-photos.mjs. */
export const PHOTOS = photosJson as Record<string, PhotoCredit>;
export function photoUrl(id: string | undefined, full = false) {
  const p = id ? PHOTOS[id] : undefined;
  return p ? import.meta.env.BASE_URL + (full ? p.file : (p.thumb ?? p.file)) : undefined;
}

export function initials(name: string) {
  const parts = name.split(/\s+/).filter((p) => /^[A-ZÉÈ]/.test(p));
  const first = parts[0]?.[0] ?? '';
  const last = parts[parts.length - 1]?.[0] ?? '';
  return (first + last).toUpperCase();
}

/** Position « actualisée » = programme + dérive mesurée dans les déclarations récentes. */
export function position(c: Candidate, withDrift: boolean) {
  const clamp = (v: number) => Math.max(-10, Math.min(10, v));
  if (!withDrift || !c.drift) return { eco: c.eco, soc: c.soc };
  return { eco: clamp(c.eco + c.drift.eco), soc: clamp(c.soc + c.drift.soc) };
}

export { formatDate, num, pct } from './format';

/** Définition des deux axes, affichée partout où une étiquette apparaît. */
export const AXES = {
  eco: {
    name: 'Économie',
    question: "Quel rôle pour l'État dans l'économie ?",
    left: 'Interventionniste',
    right: 'Libéral',
    leftDef: "Plus d'État : dépense publique, redistribution, hausse des salaires et des impôts sur le capital, protection sociale étendue, nationalisations.",
    rightDef: "Plus de marché : baisse des dépenses publiques et des impôts, allègement des règles et des cotisations, recul de l'âge de la retraite, capitalisation.",
  },
  soc: {
    name: 'Société',
    question: "Priorité aux libertés individuelles ou à l'autorité ?",
    left: 'Progressiste',
    right: 'Conservateur',
    leftDef: 'Priorité aux libertés individuelles et aux droits nouveaux : ouverture migratoire, approche préventive de la délinquance, évolution des mœurs (cannabis, fin de vie).',
    rightDef: "Priorité à l'ordre et à la tradition : restriction de l'immigration, sévérité pénale, autorité à l'école, souveraineté nationale, prudence sur les mœurs.",
  },
} as const;

function band(v: number, words: [string, string, string, string, string]) {
  if (v <= -7) return words[0];
  if (v <= -2) return words[1];
  if (v < 2) return words[2];
  if (v < 7) return words[3];
  return words[4];
}
export function ecoLabel(v: number) {
  return band(v, ['Très interventionniste', 'Interventionniste', 'Centre', 'Libéral', 'Très libéral']);
}
export function socLabel(v: number) {
  return band(v, ['Très progressiste', 'Progressiste', 'Centre', 'Conservateur', 'Très conservateur']);
}
/** Score lisible : « +8 / 10 ». */
export function fmtScore(v: number) {
  const r = Math.round(v * 10) / 10;
  return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toLocaleString('fr-FR') + ' / 10';
}

/** Ce qu'a mesuré l'analyse des déclarations récentes, en clair. */
export function driftSummary(c: Candidate): { moved: boolean; text: string } {
  if (!c.drift) return { moved: false, text: 'Pas encore analysé.' };
  const parts: string[] = [];
  if (Math.abs(c.drift.eco) >= 0.15) parts.push(`${c.drift.eco > 0 ? 'plus libéral' : 'plus interventionniste'} (${c.drift.eco > 0 ? '+' : '−'}${Math.abs(c.drift.eco).toLocaleString('fr-FR')})`);
  if (Math.abs(c.drift.soc) >= 0.15) parts.push(`${c.drift.soc > 0 ? 'plus conservateur' : 'plus progressiste'} (${c.drift.soc > 0 ? '+' : '−'}${Math.abs(c.drift.soc).toLocaleString('fr-FR')})`);
  return parts.length ? { moved: true, text: 'Inflexion : ' + parts.join(', ') } : { moved: false, text: 'Aucune inflexion : ligne conforme au programme' };
}

// ───────── Sondages : moyenne lissée ─────────

const DAY = 86400000;
export const toTime = (iso: string) => new Date(iso + 'T12:00:00').getTime();

export interface TrendPoint {
  t: number;
  v: number;
}

/**
 * Moyenne glissante pondérée (noyau gaussien, demi-largeur ~ `bandwidthDays`),
 * calculée sur une grille hebdomadaire. Ne s'étend pas au-delà du premier / dernier sondage du candidat.
 */
export function smoothTrend(points: { t: number; v: number }[], bandwidthDays = 21): TrendPoint[] {
  if (points.length === 0) return [];
  const sorted = [...points].sort((a, b) => a.t - b.t);
  const start = sorted[0].t;
  const end = sorted[sorted.length - 1].t;
  const out: TrendPoint[] = [];
  const bw = bandwidthDays * DAY;
  const step = 7 * DAY;
  for (let t = start; t <= end + 1; t += step) {
    let wsum = 0;
    let vsum = 0;
    for (const p of sorted) {
      const d = (p.t - t) / bw;
      if (Math.abs(d) > 3) continue;
      const w = Math.exp(-0.5 * d * d);
      wsum += w;
      vsum += w * p.v;
    }
    if (wsum > 0.05) out.push({ t, v: vsum / wsum });
  }
  // dernier point exactement à la date du dernier sondage
  if (out.length && out[out.length - 1].t < end) {
    let wsum = 0;
    let vsum = 0;
    for (const p of sorted) {
      const d = (p.t - end) / bw;
      if (Math.abs(d) > 3) continue;
      const w = Math.exp(-0.5 * d * d);
      wsum += w;
      vsum += w * p.v;
    }
    if (wsum > 0) out.push({ t: end, v: vsum / wsum });
  }
  return out;
}

export function valueAt(trend: TrendPoint[], t: number): number | undefined {
  if (!trend.length || t < trend[0].t || t > trend[trend.length - 1].t) return undefined;
  for (let i = 1; i < trend.length; i++) {
    if (trend[i].t >= t) {
      const a = trend[i - 1];
      const b = trend[i];
      const r = (t - a.t) / (b.t - a.t || 1);
      return a.v + r * (b.v - a.v);
    }
  }
  return trend[trend.length - 1].v;
}

export const DAY_MS = DAY;
