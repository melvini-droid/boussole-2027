/**
 * Simulateur de budget : mesures discutées dans la campagne dont un ordre de grandeur budgétaire est publié.
 * Chaque fourchette reprend le chiffrage cité dans le dossier de l'idée (src/data/issue-details/<issue>.json, champ cost),
 * qui en donne la source. Montants en milliards d'euros par an : positif = creuse le déficit, négatif = le réduit.
 * Ce sont des effets « statiques » : ni les réactions des acteurs ni les effets sur la croissance ne sont pris en compte.
 */
export interface BudgetMeasure {
  key: string;
  label: string;
  /** Fourchette annuelle (Md€), low ≤ high. */
  low: number;
  high: number;
  /** Idée dont le dossier cite ce chiffrage. */
  issue: string;
  source: string;
  /** Mesures exclusives : on ne peut en cocher qu'une par groupe. */
  group?: string;
  note?: string;
}

export const BUDGET_MEASURES: BudgetMeasure[] = [
  { key: 'abroger-2023', label: 'Abroger la réforme des retraites de 2023', low: 10, high: 15, issue: 'retraite_62', source: 'Cour des comptes 2025, Institut Montaigne 2024', note: 'Manque à gagner à l’horizon 2030-2035.' },
  { key: 'retraite-60', label: 'En plus, ramener l’âge légal de 62 à 60 ans', low: 27, high: 27, issue: 'retraite_62', source: 'Institut Montaigne (chiffrage 2022)' },
  { key: 'smic-1600', label: 'SMIC à 1 600 € net', low: 17, high: 21, issue: 'smic_hausse', source: 'Institut Montaigne (chiffrage 2024)', note: 'Coût pour les finances publiques (allègements de cotisations, rémunérations publiques).' },
  { key: 'postes-plus', label: 'Créer 500 000 postes dans les services publics', low: 25, high: 30, issue: 'service_public_renfort', source: 'Ordre de grandeur : 50 000 à 60 000 € par agent et par an', group: 'emploi-public', note: 'Une fois tous les postes pourvus, hors pensions futures.' },
  { key: 'postes-moins', label: 'Supprimer 100 000 postes de fonctionnaires', low: -5, high: -5, issue: 'service_public_renfort', source: 'Ordre de grandeur : 50 000 € par agent et par an', group: 'emploi-public' },
  { key: 'baisse-impots-30', label: 'Baisser de ≈ 30 Md€ les impôts et cotisations des entreprises', low: 30, high: 30, issue: 'baisse_impots_entreprises', source: 'Montant annoncé dans plusieurs programmes 2027', note: 'Sans les économies que certains programmes y associent.' },
  { key: 'isf', label: 'Rétablir l’ISF', low: -3, high: -2, issue: 'isf_retour', source: 'Comparaison ISF 2017 / IFI', note: 'Avant comportements d’évitement.' },
  { key: 'zucman', label: 'Taxe Zucman (2 % sur les patrimoines de plus de 100 M€)', low: -20, high: -5, issue: 'taxe_zucman', source: 'G. Zucman (≈ 20 Md€), Parti socialiste (≈ 15 Md€), économistes critiques (≈ 5 Md€ ou moins)', note: 'Certaines études avancent même une perte de recettes en cas d’exil massif.' },
  { key: 'cannabis', label: 'Légaliser le cannabis (monopole d’État)', low: -2.8, high: -2, issue: 'legalisation_cannabis', source: 'Conseil d’analyse économique, note n° 52 (2019)' },
];
