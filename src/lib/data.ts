import candidatesJson from '../data/candidates.json';
import pollsJson from '../data/polls.json';
import newsJson from '../data/news.json';
import type { Candidate, NewsItem, PollsData } from '../types';

export const CANDIDATES = (candidatesJson as unknown as { candidates: Candidate[] }).candidates;
export interface RaceContext {
  summary: string;
  updatedAt: string;
  firstRound?: string;
  secondRound?: string;
  sponsorshipDeadline?: string;
  events?: { date: string; text: string; url?: string }[];
  upcoming?: { date: string; event: string; source?: string }[];
  sources?: string[];
}
export const CONTEXT = (candidatesJson as unknown as { context?: RaceContext }).context;
export const POLLS = pollsJson as unknown as PollsData;
export const NEWS = (newsJson as unknown as { updatedAt: string; items: Record<string, NewsItem[]> });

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
export function colorFor(name: string): string {
  const c = candidateByName(name);
  if (c) return c.color;
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return FALLBACK_COLORS[h % FALLBACK_COLORS.length];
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

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('fr-FR', opts);
}

export function ecoLabel(v: number) {
  if (v <= -7) return 'Très social / interventionniste';
  if (v <= -2) return 'Plutôt social';
  if (v < 2) return 'Centre';
  if (v < 7) return 'Plutôt libéral';
  return 'Très libéral';
}
export function socLabel(v: number) {
  if (v <= -7) return 'Très progressiste / permissif';
  if (v <= -2) return 'Plutôt progressiste';
  if (v < 2) return 'Centre';
  if (v < 7) return 'Plutôt ferme / conservateur';
  return 'Très ferme / autoritaire';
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
