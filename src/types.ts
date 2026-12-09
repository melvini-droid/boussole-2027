export type Outcome = 'succès' | 'mitigé' | 'échec' | 'débattu' | 'en cours';

export interface Precedent {
  title: string;
  where: string;
  when: string;
  what: string;
  outcome: Outcome;
  result: string;
  source?: string;
}

export interface Issue {
  key: string;
  theme: string;
  title: string;
  /** Affirmation posée dans le quiz (on répond d'accord / pas d'accord). */
  statement: string;
  /** Contribution à l'axe économique quand on est d'accord (+ = libéral, - = social). */
  eco: number;
  /** Contribution à l'axe sociétal quand on est d'accord (+ = ferme/conservateur, - = progressiste/permissif). */
  soc: number;
  summary: string;
  how: string;
  pros: string[];
  cons: string[];
  figures: { label: string; value: string }[];
  precedents: Precedent[];
}

export interface Proposal {
  text: string;
  theme: string;
  issue?: string;
  source?: string;
  /** Effet de la mesure sur l'axe économique (−2 interventionniste … +2 libéral). */
  eco?: number;
  /** Effet de la mesure sur l'axe sociétal (−2 progressiste … +2 conservateur). */
  soc?: number;
  /** En quoi la mesure situe le candidat. */
  why?: string;
  /** Mesure phare (3-4 par candidat). */
  flagship?: boolean;
}

export interface Statement {
  date: string;
  text: string;
  outlet?: string;
  url?: string;
  paraphrase?: boolean;
  approx?: boolean;
}

export interface NewsItem {
  date: string;
  title: string;
  url: string;
  source?: string;
}

export interface Candidate {
  id: string;
  name: string;
  party: string;
  partyShort: string;
  color: string;
  status: 'déclaré' | 'pressenti' | 'incertain';
  statusNote: string;
  born?: number;
  role: string;
  bio: string;
  /** La ligne politique en une phrase. */
  summary?: string;
  keyFacts?: { label: string; value: string }[];
  /** Position issue du programme (-10..10). */
  eco: number;
  soc: number;
  ecoWhy: string;
  socWhy: string;
  /** Ajustement issu de l'analyse des déclarations récentes (mis à jour automatiquement). */
  drift?: { eco: number; soc: number; note: string; updatedAt: string; model?: string };
  issues: Record<string, number>;
  /** Fiabilité des positions estimées (« faible », « moyenne »…), par sujet. */
  issuesConfidence?: Record<string, string>;
  proposalsNote?: string;
  proposals: Proposal[];
  statements: Statement[];
}

export interface Poll {
  institute: string;
  fieldStart?: string;
  fieldEnd: string;
  sample?: number;
  scenario?: string;
  results: Record<string, number>;
}

export interface SecondRoundPoll {
  institute: string;
  fieldEnd: string;
  matchup: [string, string];
  results: Record<string, number>;
}

export interface PollsData {
  source: string;
  updatedAt: string;
  firstRound: Poll[];
  secondRound: SecondRoundPoll[];
}

/** Compléments d'analyse d'une idée (src/data/issue-details/<key>.json). */
export interface IssueDetail {
  key: string;
  stakes: string;
  variants: { label: string; candidates: string[]; text: string }[];
  cost: string;
  winners: string[];
  losers: string[];
  implementation: { vehicle: string; difficulty: 'faible' | 'moyenne' | 'élevée'; text: string };
  takeaway: string;
  precedents: { objective: string; verdictWhy: string; lesson: string; outcome?: Outcome }[];
  sources?: { label: string; url: string }[];
}

/** Ce que le tableau des idées affiche d'un dossier, sans charger le dossier complet. */
export interface IssueSummary {
  vehicle?: string;
  difficulty?: IssueDetail['implementation']['difficulty'];
  /** Verdict corrigé de chaque précédent (null = verdict d'origine de issues.ts). */
  outcomes: (Outcome | null)[];
}
