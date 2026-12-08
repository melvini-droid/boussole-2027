/**
 * Chiffres clés de la France — uniquement des sources officielles (Insee, SSMSI, DGEF, DREES, loi de finances).
 * À mettre à jour à la main à chaque nouvelle publication : chaque bloc indique sa date de référence et sa source.
 * Dernière vérification : 8 décembre 2026.
 */

export type Source = { label: string; url: string };

export const STATS_CHECKED_AT = '2026-12-08';

/* ───────────── Dette publique (au sens de Maastricht, Insee) ───────────── */
export const DEBT = {
  /** Dernier chiffre officiel : fin du 2ᵉ trimestre 2026 (publié le 29 septembre 2026). */
  amount: 3595.5e9,
  asOf: '2026-06-30T23:59:59+02:00',
  asOfLabel: 'fin juin 2026',
  pctGdp: 119.0,
  /** Un an plus tôt (fin juin 2025) : sert à calculer le rythme d'augmentation. */
  amountYearBefore: 3416.3e9,
  pctGdpYearBefore: 115.6,
  /** Hausse au cours des deux derniers trimestres publiés. */
  lastQuarterRise: 59.6e9,
  previousQuarterRise: 75.8e9,
  netDebt: 3366.8e9,
  netDebtPctGdp: 111.4,
  /** Prévision du gouvernement (PLF 2027). */
  forecast2027PctGdp: 121.7,
  nextRelease: 'mi-décembre 2026 (3ᵉ trimestre)',
  sources: [
    { label: 'Insee — Dette des administrations publiques, 2ᵉ trimestre 2026', url: 'https://www.insee.fr/fr/statistiques/9053525' },
    { label: 'Insee — Dette des administrations publiques, 2ᵉ trimestre 2025 (point de comparaison)', url: 'https://www.insee.fr/fr/statistiques/8644919' },
  ] as Source[],
};

/** Déficit et dépenses publiques en 2025 (Insee, comptes nationaux). */
export const PUBLIC_FINANCES_2025 = {
  deficit: 152.5e9,
  deficitPctGdp: 5.1,
  deficitPctGdp2024: 5.8,
  spending: 1714.1e9,
  spendingPctGdp: 57.3,
  interestApu: 65.7e9,
  interestPctGdp: 2.2,
  debtEnd2025PctGdp: 115.7,
  sources: [
    { label: 'Insee — Comptes nationaux des administrations publiques 2025', url: 'https://www.insee.fr/fr/statistiques/8997691' },
    { label: 'Vie-publique — 152,5 milliards d’euros de déficit public en 2025', url: 'https://www.vie-publique.fr/en-bref/302659-1525-milliards-deuros-de-deficit-public-en-2025' },
  ] as Source[],
};

/* ───────────── Où va l'argent ? ───────────── */
export type Slice = { key: string; label: string; value: number; note?: string; color: string };

/**
 * Budget général de l'État 2026 (loi n° 2026-103 du 19 février 2026, état B), crédits de paiement en milliards d'euros,
 * hors mission « Remboursements et dégrèvements » (145,6 Md€ d'impôts rendus, qui ne sont pas une politique publique).
 * Les crédits incluent les cotisations de l'État pour les pensions de ses agents.
 */
export const STATE_BUDGET_2026: { total: number; refunds: number; deficit: number; slices: Slice[]; others: { label: string; value: number }[]; sources: Source[] } = {
  total: 448.3,
  refunds: 145.6,
  deficit: 134.6,
  slices: [
    { key: 'ecole', label: 'École (enseignement scolaire)', value: 89.6, color: '#2f5d8a', note: 'Surtout les salaires des enseignants et personnels, de la maternelle au lycée. Premier budget de l’État.' },
    { key: 'armee', label: 'Armées (défense)', value: 66.5, color: '#5a6470', note: 'Hausse rapide avec la loi de programmation militaire ; 92,8 Md€ d’engagements pluriannuels (armements).' },
    { key: 'dette', label: 'Charge de la dette', value: 60.3, color: '#b2321e', note: 'Intérêts payés sur la dette de l’État (pas le remboursement du capital, refinancé par de nouveaux emprunts).' },
    { key: 'recherche', label: 'Recherche & universités', value: 31.6, color: '#6b4c9a' },
    { key: 'solidarite', label: 'Solidarité (prime d’activité, AAH…)', value: 31.3, color: '#c0762b' },
    { key: 'securite', label: 'Police & gendarmerie', value: 25.8, color: '#1f4e5a' },
    { key: 'ecologie', label: 'Écologie & transports', value: 22.8, color: '#1f6b3a' },
    { key: 'logement', label: 'Logement & territoires', value: 22.6, color: '#8a5a00' },
    { key: 'emploi', label: 'Travail & emploi', value: 20.8, color: '#a8476b' },
    { key: 'justice', label: 'Justice & prisons', value: 13.0, color: '#7a7f3a' },
    { key: 'finances', label: 'Impôts & finances publiques', value: 11.0, color: '#9b6b5a' },
    { key: 'autres', label: 'Autres missions', value: 53.0, color: '#b8a88a' },
  ],
  others: [
    { label: 'Régimes sociaux et de retraite (SNCF, RATP, marins…)', value: 6.1 },
    { label: 'Administration territoriale (préfectures)', value: 5.1 },
    { label: 'France 2030 (investissements)', value: 4.4 },
    { label: 'Agriculture', value: 4.1 },
    { label: 'Collectivités territoriales', value: 4.0 },
    { label: 'Culture', value: 3.7 },
    { label: 'Aide publique au développement', value: 3.6 },
    { label: 'Économie', value: 3.5 },
    { label: 'Action extérieure (diplomatie)', value: 3.5 },
    { label: 'Outre-mer', value: 3.3 },
    { label: 'Immigration, asile et intégration', value: 2.1 },
    { label: 'Santé', value: 1.9 },
    { label: 'Anciens combattants', value: 1.7 },
    { label: 'Sport, jeunesse et vie associative', value: 1.3 },
    { label: 'Pouvoirs publics (Élysée, Parlement…)', value: 1.1 },
    { label: 'Services du Premier ministre', value: 1.1 },
    { label: 'Conseil et contrôle de l’État', value: 0.9 },
    { label: 'Médias, livre et industries culturelles', value: 0.7 },
    { label: 'Fonction publique', value: 0.5 },
    { label: 'Crédits non répartis', value: 0.5 },
  ],
  sources: [
    { label: 'Loi n° 2026-103 du 19 février 2026 de finances pour 2026, état B (détail par mission, via Comptes Publics)', url: 'https://comptespublics.fr/lois-de-finances/2026' },
    { label: 'Vie-publique — Budget de l’État 2026', url: 'https://www.vie-publique.fr/loi/300444-budget-de-letat-2026-loi-de-finances-2026' },
  ],
};

/**
 * Toute la dépense publique 2025 (État + Sécurité sociale + collectivités), par fonction (nomenclature COFOG), en Md€.
 * Insee Première n° 2140, 2 décembre 2026. Les intérêts sont isolés des « services généraux ».
 */
export const PUBLIC_SPENDING_2025: { total: number; slices: Slice[]; sources: Source[] } = {
  total: 1714.1,
  slices: [
    { key: 'social', label: 'Retraites & protection sociale', value: 715.0, color: '#c0762b', note: 'Pensions de retraite (premier poste), famille, chômage, handicap, RSA, logement… Surtout versées par la Sécurité sociale.' },
    { key: 'sante', label: 'Santé', value: 267.6, color: '#a8476b', note: 'Remboursements de soins, médicaments, hôpital public.' },
    { key: 'economie', label: 'Affaires économiques & transports', value: 168.8, color: '#8a5a00', note: 'Aides aux entreprises, transports, énergie, agriculture.' },
    { key: 'ecole', label: 'Enseignement', value: 149.6, color: '#2f5d8a', note: 'De la maternelle à l’université (État et collectivités).' },
    { key: 'admin', label: 'Administration générale', value: 122.3, color: '#9b6b5a', note: 'Fonctionnement des administrations, diplomatie, transferts entre collectivités.' },
    { key: 'dette', label: 'Intérêts de la dette', value: 65.7, color: '#b2321e', note: 'Pour l’ensemble des administrations publiques, très majoritairement à la charge de l’État.' },
    { key: 'armee', label: 'Défense', value: 56.7, color: '#5a6470' },
    { key: 'securite', label: 'Ordre & sécurité (police, justice)', value: 53.1, color: '#1f4e5a' },
    { key: 'culture', label: 'Loisirs, culture & culte', value: 43.6, color: '#6b4c9a' },
    { key: 'logement', label: 'Logement & équipements collectifs', value: 42.4, color: '#7a7f3a' },
    { key: 'environnement', label: 'Environnement', value: 29.4, color: '#1f6b3a' },
  ],
  sources: [{ label: 'Insee Première n° 2140 — Les dépenses publiques par fonction en 2025 (déc. 2026)', url: 'https://insee.fr/fr/statistiques/9164148' }],
};

/* ───────────── Économie ───────────── */
export const ECONOMY = {
  gdp2025: 2991.1e9,
  growth2025: 0.8,
  growth2024: 1.5,
  /** Croissance trimestrielle du PIB en volume. */
  quarters: [
    { label: 'T2 2026', value: 0.0 },
    { label: 'T3 2026', value: -0.2 },
  ],
  carryOver2026: 0.1,
  population: 68.85e6,
  populationLabel: 'début 2025',
  sources: [
    { label: 'Insee — Comptes nationaux annuels 2025 (PIB 2 991,1 Md€, croissance +0,8 %)', url: 'https://www.insee.fr/fr/statistiques/8996855' },
    { label: 'Insee — Comptes nationaux trimestriels, résultats détaillés du 3ᵉ trimestre 2026', url: 'https://insee.fr/fr/statistiques/9165918' },
  ] as Source[],
};

/* ───────────── Travail & retraites ───────────── */
export const WORK = {
  activePopulation: 31.8e6,
  employed: 29.383e6,
  employmentRate: 69.3,
  activityRate: 75.1,
  yearLabel: '2025 (moyenne annuelle)',
  unemployed: 2.63e6,
  unemploymentRate: 8.2,
  unemploymentRateYearBefore: 7.8,
  youthUnemploymentRate: 21.0,
  unemployedLabel: '3ᵉ trimestre 2026',
  retirees: 17.3e6,
  pensioners: 18.2e6,
  survivorPensions: 4.4e6,
  retireesLabel: 'fin 2024',
  avgPensionGross: 1705,
  avgPensionWomen: 1383,
  avgPensionMen: 2186,
  sources: [
    { label: 'Insee — Activité, emploi et chômage en 2025 (enquête Emploi)', url: 'https://www.insee.fr/fr/statistiques/8977307?sommaire=8977323' },
    { label: 'Insee — Chômage au sens du BIT, 3ᵉ trimestre 2026', url: 'https://insee.fr/fr/statistiques/9118603' },
    { label: 'DREES — Effectifs de retraités et montants des pensions (données 2024)', url: 'https://drees.solidarites-sante.gouv.fr/communique-de-presse-jeux-de-donnees/jeux-de-donnees/effectifs-de-retraites-et-montants-des' },
  ] as Source[],
};

/* ───────────── Délinquance enregistrée (SSMSI, année 2025) ───────────── */
export type CrimeStat = { label: string; value: number; unit: string; change: number | null; kind: 'crime' | 'délit' | 'mixte'; note?: string };

export const SECURITY = {
  year: 2025,
  items: [
    { label: 'Homicides', value: 975, unit: 'victimes', change: 0, kind: 'crime', note: 'Dont 874 homicides intentionnels ; stable après la hausse de 2020-2023.' },
    { label: 'Tentatives d’homicide', value: 4477, unit: 'victimes', change: 4, kind: 'crime' },
    { label: 'Viols et tentatives de viol', value: 50100, unit: 'victimes', change: 9, kind: 'crime', note: 'La hausse reflète aussi une libération de la parole : davantage de plaintes, y compris pour des faits anciens.' },
    { label: 'Vols avec armes', value: 7900, unit: 'infractions', change: -8, kind: 'crime' },
    { label: 'Violences physiques', value: 472400, unit: 'victimes', change: 5, kind: 'délit', note: 'Dont 256 700 dans le cadre familial et 215 700 hors du cadre familial.' },
    { label: 'Violences sexuelles (toutes)', value: 132100, unit: 'victimes', change: 8, kind: 'mixte', note: 'Inclut les viols (crimes) et les agressions, harcèlement ou exhibition (délits).' },
    { label: 'Vols violents sans arme', value: 49200, unit: 'infractions', change: 2, kind: 'délit' },
    { label: 'Vols sans violence contre des personnes', value: 622100, unit: 'victimes', change: 2, kind: 'délit' },
    { label: 'Cambriolages de logement', value: 211600, unit: 'infractions', change: -3, kind: 'délit' },
    { label: 'Vols de véhicules', value: 124800, unit: 'véhicules', change: -9, kind: 'délit' },
    { label: 'Vols dans les véhicules', value: 233400, unit: 'véhicules', change: -9, kind: 'délit' },
    { label: 'Destructions et dégradations', value: 539100, unit: 'infractions', change: 2, kind: 'délit' },
    { label: 'Escroqueries et fraudes', value: 448300, unit: 'victimes', change: 7, kind: 'délit' },
    { label: 'Usage de stupéfiants', value: 309800, unit: 'mis en cause', change: 7, kind: 'délit' },
    { label: 'Trafic de stupéfiants', value: 57100, unit: 'mis en cause', change: 9, kind: 'délit' },
    { label: 'Refus d’obtempérer', value: 28200, unit: 'infractions', change: 10, kind: 'délit' },
  ] as CrimeStat[],
  sources: [
    { label: 'SSMSI — Insécurité et délinquance en 2025 : bilan statistique (juillet 2026)', url: 'https://statistiques.interieur.gouv.fr/ssmsi/publications/insecurite-et-delinquance-en-2025-bilan-statistique-et-atlas-departemental' },
    { label: 'SSMSI — Chiffres clés, édition 2026 (novembre 2026)', url: 'https://statistiques.interieur.gouv.fr/ssmsi/files/ssmsi/2026-11/SSMSI%20Chiffres%20cle%CC%81s%202026.pdf' },
  ] as Source[],
};

/* ───────────── Immigration ───────────── */
export const IMMIGRATION = {
  immigrants: 7.97e6,
  immigrantsPct: 11.6,
  foreigners: 6.3e6,
  foreignersPct: 9.2,
  naturalizedShare: 33,
  stockLabel: '2025 (estimation provisoire)',
  immigrantsPct1999: 7.3,
  firstPermits: 384230,
  firstPermitsChange: 11.2,
  humanitarianPermits: 92600,
  asylumApplications: 151665,
  asylumChange: -3.7,
  removals: 24985,
  removalsChange: 15.7,
  nationalityAcquisitions: 98139,
  nationalityChange: -5.3,
  naturalizationsByDecree: 42063,
  flowsLabel: 'année 2025',
  sources: [
    { label: 'Insee — L’essentiel sur… les immigrés et les étrangers', url: 'https://insee.fr/fr/statistiques/3633212' },
    { label: 'Vie-publique — Immigration : les chiffres 2025 (DGEF, ministère de l’Intérieur)', url: 'https://www.vie-publique.fr/en-bref/301795-immigration-les-chiffres-2025' },
    { label: 'DGEF — L’accès à la nationalité française en 2025', url: 'https://www.immigration.interieur.gouv.fr/chiffres-de-limmigration-en-france/lacces-a-nationalite-francaise-pour-lannee-2025-moins-dacquisitions-de-nationalite-francaise-par' },
  ] as Source[],
};
