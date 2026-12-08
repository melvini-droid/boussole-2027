/**
 * Séries longues pour « Comparer dans le temps » (onglet La France en chiffres).
 * Une valeur par décennie (1960, 1970… ou l'année la plus proche disponible), puis le dernier chiffre connu.
 * Uniquement des chiffres lus dans une source officielle ou académique (vérifiés le 8 décembre 2026).
 * Une année sans chiffre fiable est simplement absente ; la raison est donnée dans `caveat`.
 */
import type { Source } from './france-stats';

export type HistoryPoint = {
  year: number;
  /** Libellé affiché à la place de l'année (ex. « 1960-70 », « 1962 »). */
  label?: string;
  value: number | null;
  note?: string;
};

export type HistorySeries = {
  key: string;
  label: string;
  /** Unité affichée sous le graphique, ex. « faits enregistrés pour 100 000 habitants ». */
  unit: string;
  /** Unité plus courte pour la phrase de titre, si `unit` est longue. */
  unitShort?: string;
  /** pct : écart en points ; diff : écart absolu en `diffUnit` ; count / rate : multiplicateur ou %. */
  kind: 'count' | 'rate' | 'pct' | 'diff';
  diffUnit?: string;
  digits?: number;
  /** Affiche le signe + des valeurs positives (soldes). */
  signed?: boolean;
  /** true : une hausse est une mauvaise nouvelle (couleur de l'écart). Absent : neutre. */
  higherIsWorse?: boolean;
  caveat?: string;
  points: HistoryPoint[];
  sources: Source[];
};

/* Sources communes */
const INSEE_COMPTES: Source = { label: 'Insee — Comptes nationaux annuels base 2020 (séries longues, mai 2026)', url: 'https://www.insee.fr/fr/statistiques/8988845' };
const INSEE_DETTE: Source = { label: 'Insee — Dette des administrations publiques au sens de Maastricht, 1978-2025', url: 'https://www.insee.fr/fr/statistiques/2830192' };
const FMI_DETTE: Source = { label: 'FMI — Public Finances in Modern History (dette avant 1978)', url: 'https://www.imf.org/external/datamapper/d@FPP/FRA' };
const INSEE_PIB: Source = { label: 'Insee — PIB en volume et PIB par habitant, séries longues', url: 'https://www.insee.fr/fr/statistiques/8988797' };
const INSEE_CHOMAGE: Source = { label: 'Insee — Évolution du chômage depuis 1975 (édition 2026)', url: 'https://www.insee.fr/fr/statistiques/8733053' };
const INSEE_CHOMAGE_ANCIEN: Source = { label: 'Insee — Le chômage depuis les années 1960 (Économie et Statistique n° 510-512)', url: 'https://www.insee.fr/fr/statistiques/fichier/4253035/510_511_512_Marchand_Minni_FR.pdf' };
const CNAV: Source = { label: 'Cnav — Abrégé statistique (rapport démographique du régime général)', url: 'https://www.lassuranceretraite.fr/portail-info/files/live/sites/pub/files/PDF/abrege-statistiques-2019.pdf' };
const INSEE_RAPPORT_DEMO: Source = { label: 'Insee / Drees — Cotisants et retraités tous régimes, 2004-2023', url: 'https://www.insee.fr/fr/statistiques/2415121' };
const INSEE_EV: Source = { label: 'Insee — Bilan démographique 2025, espérance de vie (série rétrospective)', url: 'https://www.insee.fr/fr/statistiques/8721189' };
const INSEE_IMMIGRES: Source = { label: 'Insee — L’essentiel sur… les immigrés et les étrangers', url: 'https://www.insee.fr/fr/statistiques/3633212' };
const INSEE_ORIGINES: Source = { label: 'Insee Références 2023 — Diversité des origines géographiques des immigrés', url: 'https://www.insee.fr/fr/statistiques/6793226' };
const INSEE_ASILE: Source = { label: 'Insee Références 2023 — Premières demandes d’asile à l’Ofpra depuis 1983', url: 'https://www.insee.fr/fr/statistiques/6793252' };
const ASILE_1960: Source = { label: 'M. Emeriau — La demande d’asile à l’Ofpra de 1960 à 1989', url: 'https://memeriau.github.io/files/lademandedasilealofpra.pdf' };
const OFPRA_2002: Source = { label: 'Ofpra — Rapport d’activité 2002 (demandes depuis 1981)', url: 'https://www.vie-publique.fr/files/rapport/pdf/034000243.pdf' };
const DGEF_2025: Source = { label: 'DGEF — Rapport au Parlement « Les étrangers en France » 2025', url: 'https://www.immigration.interieur.gouv.fr/sites/dgef/files/medias/documents/2026-10/INTV2623196X_Rapport%20au_Parlement_2025_28sept2026.pdf' };
const INSEE_NATIONALITE: Source = { label: 'Insee — Acquisitions de la nationalité française, 2008-2025', url: 'https://www.insee.fr/fr/statistiques/2381644' };
const INSEE_IMMIGRES_2005: Source = { label: 'Insee — Les immigrés en France, édition 2005 (acquisitions 1995-2003)', url: 'https://www.insee.fr/fr/statistiques/fichier/1371777/IMMFRA05.PDF' };
const SENAT_CRIMINALITE: Source = { label: 'Sénat — Évolution de la criminalité en France métropolitaine 1960-2001 (données du ministère de l’Intérieur)', url: 'https://www.senat.fr/rap/l02-068-322/l02-068-32227.html' };
const ETAT_4001: Source = { label: 'data.gouv.fr — Crimes et délits enregistrés par la police et la gendarmerie depuis 1996 (état 4001)', url: 'https://www.data.gouv.fr/fr/datasets/chiffres-departementaux-mensuels-relatifs-aux-crimes-et-delits-enregistres-par-les-services-de-police-et-de-gendarmerie-depuis-janvier-1996/' };
const SSMSI_SERIES: Source = { label: 'SSMSI — Base des séries chronologiques (novembre 2026)', url: 'https://www.data.gouv.fr/datasets/62b02e970a264df3467b6c42' };
const SSMSI_2025: Source = { label: 'SSMSI — Insécurité et délinquance en 2025', url: 'https://statistiques.interieur.gouv.fr/ssmsi/publications/insecurite-et-delinquance-en-2025-bilan-statistique-et-atlas-departemental' };
const AN_TENTATIVES: Source = { label: 'Assemblée nationale — Question écrite n° 2212 (1988) : homicides et tentatives non distingués avant 1988', url: 'https://www.assemblee-nationale.fr/dyn/9/questions/QANR5L9QE2212' };
const CESDIP_HOMICIDES: Source = { label: 'CESDIP — L. Mucchielli, les homicides en France (Questions pénales, 2008)', url: 'https://www.cesdip.fr/wp-content/uploads/QP_09_2008.pdf' };
const OMS_HOMICIDES: Source = { label: 'OMS — Base de mortalité (données Inserm-CépiDc), via Our World in Data', url: 'https://ourworldindata.org/grapher/homicide-rates-across-western-europe' };

export const HISTORY: Record<'dette' | 'budget' | 'economie' | 'travail' | 'securite' | 'immigration', HistorySeries[]> = {
  /* ───────────── Dette ───────────── */
  dette: [
    {
      key: 'dette-pib',
      label: 'Dette publique',
      unit: '% du PIB, au 31 décembre',
      unitShort: 'du PIB',
      kind: 'pct',
      digits: 1,
      higherIsWorse: true,
      caveat:
        'La dette « au sens de Maastricht » n’est mesurée par l’Insee que depuis 1978. Les chiffres de 1960 et 1970 viennent d’une compilation du FMI aux définitions différentes : retenez un ordre de grandeur de 20 à 30 % du PIB dans les années 1960-1970.',
      points: [
        { year: 1960, value: 28.5, note: 'Estimation FMI (définition différente).' },
        { year: 1970, value: 21.0, note: 'Estimation FMI (définition différente).' },
        { year: 1980, value: 21.3 },
        { year: 1990, value: 36.8 },
        { year: 2000, value: 59.7 },
        { year: 2010, value: 86.3 },
        { year: 2020, value: 114.9, note: 'Envolée liée au Covid (dépenses de soutien et chute du PIB).' },
        { year: 2025, value: 115.7, note: 'Provisoire. Mi-2026 : 119,0 %.' },
      ],
      sources: [INSEE_DETTE, FMI_DETTE],
    },
    {
      key: 'solde',
      label: 'Solde public (déficit ou excédent)',
      unit: '% du PIB (négatif = déficit)',
      unitShort: 'du PIB',
      kind: 'pct',
      digits: 1,
      signed: true,
      higherIsWorse: false,
      caveat:
        'Chiffres recalculés par l’Insee avec les règles comptables actuelles (et non ceux publiés à l’époque). Le dernier excédent des comptes publics date de 1974.',
      points: [
        { year: 1960, value: 1.2, note: 'Excédent.' },
        { year: 1970, value: 0.0, note: 'Budget à l’équilibre.' },
        { year: 1980, value: -0.4 },
        { year: 1990, value: -2.5 },
        { year: 2000, value: -1.3 },
        { year: 2010, value: -7.2, note: 'Suite de la crise financière de 2008-2009.' },
        { year: 2020, value: -8.9, note: 'Covid (−2,4 % en 2019).' },
        { year: 2025, value: -5.1, note: 'Provisoire.' },
      ],
      sources: [{ label: 'Insee — Déficit des administrations publiques au sens de Maastricht, 1949-2025', url: 'https://www.insee.fr/fr/statistiques/8988843' }],
    },
  ],

  /* ───────────── Budget ───────────── */
  budget: [
    {
      key: 'depense',
      label: 'Dépense publique',
      unit: '% du PIB (État + Sécurité sociale + collectivités)',
      unitShort: 'du PIB',
      kind: 'pct',
      digits: 1,
      caveat: 'Le pic de 2020 tient au Covid : dépenses de soutien en hausse et PIB en chute.',
      points: [
        { year: 1960, value: 35.8 },
        { year: 1970, value: 41.5 },
        { year: 1980, value: 48.0 },
        { year: 1990, value: 51.6 },
        { year: 2000, value: 52.6 },
        { year: 2010, value: 57.7 },
        { year: 2020, value: 61.7 },
        { year: 2025, value: 57.3, note: 'Provisoire.' },
      ],
      sources: [INSEE_COMPTES],
    },
    {
      key: 'prelevements',
      label: 'Impôts et cotisations (prélèvements obligatoires)',
      unit: '% du PIB',
      unitShort: 'du PIB',
      kind: 'pct',
      digits: 1,
      caveat: 'Les prélèvements obligatoires regroupent impôts et cotisations sociales, y compris ceux reversés à l’Union européenne.',
      points: [
        { year: 1960, value: 30.3 },
        { year: 1970, value: 34.0 },
        { year: 1980, value: 39.9 },
        { year: 1990, value: 41.2 },
        { year: 2000, value: 43.4 },
        { year: 2010, value: 41.4 },
        { year: 2020, value: 44.3 },
        { year: 2025, value: 43.6, note: 'Provisoire.' },
      ],
      sources: [INSEE_COMPTES],
    },
  ],

  /* ───────────── Économie ───────────── */
  economie: [
    {
      key: 'croissance',
      label: 'Croissance moyenne par décennie',
      unit: '% par an en moyenne (PIB en volume, hors inflation)',
      unitShort: 'par an',
      kind: 'pct',
      digits: 1,
      higherIsWorse: false,
      caveat:
        'Taux annuel moyen calculé à partir du PIB en volume de l’Insee. Pour la période récente, on part de 2019 pour ne pas fausser le calcul avec la chute puis le rebond du Covid (2010-2020 : +0,4 % par an).',
      points: [
        { year: 1960, label: '1960-70', value: 5.7 },
        { year: 1970, label: '1970-80', value: 3.7 },
        { year: 1980, label: '1980-90', value: 2.5 },
        { year: 1990, label: '1990-2000', value: 2.2 },
        { year: 2000, label: '2000-10', value: 1.3 },
        { year: 2010, label: '2010-19', value: 1.3 },
        { year: 2019, label: '2019-25', value: 0.9 },
      ],
      sources: [INSEE_PIB],
    },
    {
      key: 'pib-hab',
      label: 'Richesse par habitant',
      unit: '€ de PIB par habitant et par an, en euros de 2020 (inflation déduite)',
      unitShort: '€ par habitant (euros de 2020)',
      kind: 'count',
      higherIsWorse: false,
      caveat: 'Les montants anciens, en francs, ont été convertis et corrigés de la hausse des prix par l’Insee : ils mesurent un pouvoir d’achat comparable.',
      points: [
        { year: 1960, value: 10519 },
        { year: 1970, value: 16462 },
        { year: 1980, value: 22193 },
        { year: 1990, value: 26923 },
        { year: 2000, value: 32028 },
        { year: 2010, value: 34314 },
        { year: 2020, value: 34235, note: 'Année du Covid (37 163 € en 2019).' },
        { year: 2025, value: 38360 },
      ],
      sources: [INSEE_PIB],
    },
    {
      key: 'population',
      label: 'Population',
      unit: 'millions d’habitants (moyenne de l’année)',
      unitShort: 'millions d’habitants',
      kind: 'count',
      digits: 1,
      points: [
        { year: 1960, value: 46.6 },
        { year: 1970, value: 51.9 },
        { year: 1980, value: 55.1 },
        { year: 1990, value: 58.2 },
        { year: 2000, value: 60.8 },
        { year: 2010, value: 64.8 },
        { year: 2020, value: 67.7 },
        { year: 2025, value: 69.0 },
      ],
      sources: [INSEE_PIB],
    },
  ],

  /* ───────────── Travail & retraites ───────────── */
  travail: [
    {
      key: 'chomage',
      label: 'Taux de chômage',
      unit: '% des actifs (définition BIT, moyenne annuelle)',
      unitShort: 'des actifs',
      kind: 'pct',
      digits: 1,
      higherIsWorse: true,
      caveat:
        'La série actuelle de l’Insee commence en 1975. Avant, le chômage était de moins de 2 % des actifs jusqu’au milieu des années 1960 et d’environ 2,5 % en 1970, selon une ancienne définition qui n’est pas directement comparable.',
      points: [
        { year: 1975, value: 3.6 },
        { year: 1980, value: 5.6 },
        { year: 1990, value: 8.0 },
        { year: 2000, value: 8.5 },
        { year: 2010, value: 9.3 },
        { year: 2020, value: 8.1 },
        { year: 2025, value: 7.7, note: 'Moyenne annuelle (8,2 % au 3ᵉ trimestre 2026).' },
      ],
      sources: [INSEE_CHOMAGE, INSEE_CHOMAGE_ANCIEN],
    },
    {
      key: 'cotisants',
      label: 'Cotisants par retraité (régime général)',
      unit: 'salariés cotisants pour 1 retraité du régime général',
      unitShort: 'cotisants par retraité',
      kind: 'rate',
      digits: 2,
      higherIsWorse: false,
      caveat:
        'Le « 4 actifs pour 1 retraité » souvent cité pour 1960 concerne le seul régime général des salariés du privé (Cnav). Tous régimes confondus, la série commence en 2004 : 2,02 cotisants par retraité en 2004, 1,77 en 2023. Le régime général intègre les indépendants depuis 2020, d’où une rupture : la série s’arrête donc à 2020.',
      points: [
        { year: 1960, value: 4.14 },
        { year: 1970, value: 3.8 },
        { year: 1980, value: 2.68 },
        { year: 1990, value: 1.88 },
        { year: 2000, value: 1.59 },
        { year: 2010, value: 1.41 },
        { year: 2020, value: 1.32 },
      ],
      sources: [CNAV, INSEE_RAPPORT_DEMO],
    },
    {
      key: 'ev-femmes',
      label: 'Espérance de vie des femmes',
      unit: 'ans, à la naissance',
      unitShort: 'ans',
      kind: 'diff',
      diffUnit: 'ans',
      digits: 1,
      higherIsWorse: false,
      caveat: 'France métropolitaine jusqu’en 1990, puis France entière : l’écart entre les deux est d’au plus 0,1 an.',
      points: [
        { year: 1960, value: 73.6 },
        { year: 1970, value: 75.9 },
        { year: 1980, value: 78.4 },
        { year: 1990, value: 81.0 },
        { year: 2000, value: 82.8 },
        { year: 2010, value: 84.6 },
        { year: 2020, value: 85.1, note: 'Baisse due au Covid (85,6 ans en 2019).' },
        { year: 2025, value: 85.9, note: 'Provisoire.' },
      ],
      sources: [INSEE_EV],
    },
    {
      key: 'ev-hommes',
      label: 'Espérance de vie des hommes',
      unit: 'ans, à la naissance',
      unitShort: 'ans',
      kind: 'diff',
      diffUnit: 'ans',
      digits: 1,
      higherIsWorse: false,
      caveat: 'France métropolitaine jusqu’en 1990, puis France entière : l’écart entre les deux est d’au plus 0,1 an.',
      points: [
        { year: 1960, value: 67.0 },
        { year: 1970, value: 68.4 },
        { year: 1980, value: 70.2 },
        { year: 1990, value: 72.7 },
        { year: 2000, value: 75.2 },
        { year: 2010, value: 78.0 },
        { year: 2020, value: 79.1, note: 'Baisse due au Covid (79,7 ans en 2019).' },
        { year: 2025, value: 80.3, note: 'Provisoire.' },
      ],
      sources: [INSEE_EV],
    },
  ],

  /* ───────────── Délits & crimes ───────────── */
  securite: [
    {
      key: 'homicides-tentatives',
      label: 'Homicides et tentatives',
      unit: 'homicides commis ou tentés, pour 100 000 habitants (police et gendarmerie)',
      unitShort: 'pour 100 000 habitants',
      kind: 'rate',
      digits: 1,
      higherIsWorse: true,
      caveat:
        'Avant 1988, la police et la gendarmerie comptaient ensemble les homicides et les tentatives d’homicide, sans pouvoir les distinguer : pour comparer avec les années 60, 70 et 80, seul ce total est disponible. On le rapporte à la population, qui a augmenté de près de moitié depuis 1960. France métropolitaine, faits enregistrés jusqu’en 2020.',
      points: [
        { year: 1960, value: 5.95, note: '2 705 faits. Année atypique : pic d’homicides de la fin des années 1950 et du début des années 1960.' },
        { year: 1970, value: 3.31, note: '1 673 faits.' },
        { year: 1980, value: 4.19, note: '2 253 faits.' },
        { year: 1990, value: 4.46, note: '2 526 faits.' },
        { year: 2000, value: 3.68, note: '2 166 faits.' },
        { year: 2010, value: 2.78, note: '1 745 faits.' },
        { year: 2020, value: 5.85, note: '3 816 faits.' },
        {
          year: 2025,
          value: 7.9,
          note: '975 homicides + 4 477 tentatives = 5 452 victimes, France entière. Depuis 2016, le ministère compte des victimes et non plus des faits : comparaison approximative.',
        },
      ],
      sources: [SENAT_CRIMINALITE, ETAT_4001, SSMSI_2025, AN_TENTATIVES],
    },
    {
      key: 'tentatives',
      label: 'Tentatives d’homicide seules',
      unit: 'tentatives enregistrées par la police et la gendarmerie',
      unitShort: 'tentatives',
      kind: 'count',
      higherIsWorse: true,
      caveat:
        'Les tentatives ne sont comptées à part que depuis 1988, et la série publiée en ligne commence en 1996. La forte hausse depuis 2010 reflète en partie un changement de qualification : des agressions autrefois classées en « coups et blessures » sont de plus en plus poursuivies comme tentatives de meurtre. 1996-2010 : faits, France métropolitaine ; 2020-2025 : victimes, France entière.',
      points: [
        { year: 1996, value: 1210 },
        { year: 2000, value: 1116 },
        { year: 2010, value: 1071 },
        { year: 2020, value: 3115 },
        { year: 2025, value: 4477 },
      ],
      sources: [ETAT_4001, SSMSI_SERIES, SSMSI_2025, CESDIP_HOMICIDES],
    },
    {
      key: 'homicides-medical',
      label: 'Homicides (certificats de décès)',
      unit: 'décès par homicide pour 100 000 habitants (statistique médicale)',
      unitShort: 'décès pour 100 000 habitants',
      kind: 'rate',
      digits: 2,
      higherIsWorse: true,
      caveat:
        'Compte établi à partir des certificats de décès (Inserm), indépendant de la police : c’est la série la plus stable depuis les années 1950. Elle compte environ deux fois moins de cas que la police, car certains homicides sont classés en « cause indéterminée ». France métropolitaine ; dernière année disponible : 2023.',
      points: [
        { year: 1960, value: 1.57, note: '716 décès.' },
        { year: 1970, value: 0.74, note: '374 décès.' },
        { year: 1980, value: 1.01, note: '545 décès.' },
        { year: 1990, value: 1.08, note: '614 décès.' },
        { year: 2000, value: 0.85, note: '503 décès.' },
        { year: 2010, value: 0.64, note: '405 décès.' },
        { year: 2020, value: 0.65, note: '425 décès.' },
        { year: 2023, value: 0.69, note: '454 décès.' },
      ],
      sources: [OMS_HOMICIDES],
    },
    {
      key: 'total',
      label: 'Toutes infractions enregistrées',
      unit: 'crimes et délits enregistrés pour 1 000 habitants (hors délits routiers)',
      unitShort: 'pour 1 000 habitants',
      kind: 'rate',
      digits: 1,
      higherIsWorse: true,
      caveat:
        'France métropolitaine. La forte hausse des années 1970-1980 tient en partie à l’essor des vols de et dans les voitures, et au fait que l’assurance incite à porter plainte. Le ministère a cessé de publier ce total en 2015 ; 2020 est le dernier point calculable.',
      points: [
        { year: 1960, value: 15.1, note: '687 766 faits.' },
        { year: 1970, value: 22.5, note: '1 135 621 faits.' },
        { year: 1980, value: 48.9, note: '2 627 508 faits.' },
        { year: 1990, value: 61.7, note: '3 492 712 faits.' },
        { year: 2000, value: 64.1, note: '3 771 849 faits.' },
        { year: 2010, value: 54.9, note: '3 444 739 faits.' },
        { year: 2020, value: 50.0, note: '3 264 792 faits.' },
      ],
      sources: [SENAT_CRIMINALITE, ETAT_4001],
    },
    {
      key: 'vols-armes',
      label: 'Vols avec armes',
      unit: 'vols avec armes enregistrés',
      unitShort: 'vols avec armes',
      kind: 'count',
      higherIsWorse: true,
      caveat: 'Série détaillée disponible depuis 1996 seulement. 1996 : France métropolitaine ; ensuite France entière.',
      points: [
        { year: 1996, value: 22160 },
        { year: 2000, value: 26270 },
        { year: 2010, value: 17387 },
        { year: 2020, value: 8600 },
        { year: 2025, value: 7900 },
      ],
      sources: [ETAT_4001, SSMSI_SERIES, SSMSI_2025],
    },
    {
      key: 'cambriolages',
      label: 'Cambriolages de logement',
      unit: 'cambriolages de logement enregistrés',
      unitShort: 'cambriolages',
      kind: 'count',
      higherIsWorse: true,
      caveat: 'Série détaillée disponible depuis 1996 seulement. 1996 : France métropolitaine ; ensuite France entière.',
      points: [
        { year: 1996, value: 236295 },
        { year: 2000, value: 194020 },
        { year: 2010, value: 197159 },
        { year: 2020, value: 189300, note: 'Confinements.' },
        { year: 2025, value: 211600 },
      ],
      sources: [ETAT_4001, SSMSI_SERIES, SSMSI_2025],
    },
    {
      key: 'vols-vehicules',
      label: 'Vols de véhicules',
      unit: 'vols de véhicules enregistrés',
      unitShort: 'vols de véhicules',
      kind: 'count',
      higherIsWorse: true,
      caveat:
        'Série détaillée disponible depuis 1996 seulement. 1996 : France métropolitaine ; ensuite France entière ; à partir de 2020 on compte des véhicules volés.',
      points: [
        { year: 1996, value: 443772 },
        { year: 2000, value: 411158 },
        { year: 2010, value: 201389 },
        { year: 2020, value: 121800 },
        { year: 2025, value: 124800 },
      ],
      sources: [ETAT_4001, SSMSI_SERIES, SSMSI_2025],
    },
  ],

  /* ───────────── Immigration ───────────── */
  immigration: [
    {
      key: 'immigres-pct',
      label: 'Part des immigrés',
      unit: '% de la population (personnes nées étrangères à l’étranger)',
      unitShort: 'de la population',
      kind: 'pct',
      digits: 1,
      caveat:
        'Recensements exhaustifs jusqu’en 1999, puis recensement annuel par sondage. France métropolitaine jusqu’en 1982. L’Insee signale une rupture de méthode en 2024 : 2025 n’est pas strictement comparable aux années précédentes.',
      points: [
        { year: 1962, value: 6.2, note: '2,86 millions d’immigrés.' },
        { year: 1975, value: 7.4, note: '3,89 millions.' },
        { year: 1982, value: 7.4, note: '4,04 millions.' },
        { year: 1990, value: 7.3, note: '4,22 millions.' },
        { year: 1999, value: 7.3, note: '4,37 millions.' },
        { year: 2010, value: 8.5, note: '5,51 millions.' },
        { year: 2020, value: 10.2, note: '6,85 millions.' },
        { year: 2025, value: 11.6, note: '7,97 millions (provisoire).' },
      ],
      sources: [INSEE_IMMIGRES],
    },
    {
      key: 'etrangers-pct',
      label: 'Part des étrangers',
      unit: '% de la population (personnes sans la nationalité française)',
      unitShort: 'de la population',
      kind: 'pct',
      digits: 1,
      caveat:
        'Un immigré devenu Français n’est plus étranger, et un enfant d’étrangers né en France est étranger sans être immigré : les deux courbes évoluent donc différemment. En 1962, le recensement (mars) précède l’indépendance de l’Algérie : les Algériens musulmans étaient alors Français.',
      points: [
        { year: 1962, value: 4.6 },
        { year: 1975, value: 6.5 },
        { year: 1982, value: 6.8 },
        { year: 1990, value: 6.3 },
        { year: 1999, value: 5.5 },
        { year: 2010, value: 5.9 },
        { year: 2020, value: 7.6 },
        { year: 2025, value: 9.1, note: '6,3 millions (provisoire).' },
      ],
      sources: [INSEE_IMMIGRES],
    },
    {
      key: 'origine-afrique',
      label: 'Immigrés nés en Afrique',
      unit: '% des immigrés (Maghreb et reste de l’Afrique)',
      unitShort: 'des immigrés',
      kind: 'pct',
      digits: 1,
      caveat:
        'En 1968, environ trois immigrés sur quatre venaient d’un autre pays d’Europe (76,6 %) ; en 2025, c’est moins d’un sur trois (30,3 %). L’Asie passe de 2,5 % à 14,3 %.',
      points: [
        { year: 1968, value: 19.8, note: 'Maghreb 18,4 %, reste de l’Afrique 1,4 %.' },
        { year: 1999, value: 38.9, note: 'Maghreb 29,7 %, reste de l’Afrique 9,2 %.' },
        { year: 2021, value: 47.6, note: 'Maghreb 29,3 %, reste de l’Afrique 18,3 %.' },
        { year: 2025, value: 49.2, note: 'Dont Maghreb 29,2 %.' },
      ],
      sources: [INSEE_ORIGINES, INSEE_IMMIGRES],
    },
    {
      key: 'origine-europe',
      label: 'Immigrés nés en Europe',
      unit: '% des immigrés',
      unitShort: 'des immigrés',
      kind: 'pct',
      digits: 1,
      points: [
        { year: 1968, value: 76.6 },
        { year: 1999, value: 44.4 },
        { year: 2021, value: 33.1 },
        { year: 2025, value: 30.3 },
      ],
      sources: [INSEE_ORIGINES, INSEE_IMMIGRES],
    },
    {
      key: 'asile',
      label: 'Demandes d’asile',
      unit: 'premières demandes déposées à l’Ofpra (hors mineurs accompagnants)',
      unitShort: 'premières demandes',
      kind: 'count',
      caveat:
        'Pour comparer dans le temps, on utilise les premières demandes à l’Ofpra (82 926 en 2025). Le chiffre de 151 665 affiché plus haut compte toutes les demandes enregistrées en préfecture, y compris les réexamens, les procédures « Dublin » et les mineurs. Les chiffres des années 1960-1970 sont des reconstitutions.',
      points: [
        { year: 1960, value: 9114 },
        { year: 1976, value: 18478, note: 'Seulement 2 188 en 1974 : la demande a décuplé en deux ans.' },
        { year: 1981, value: 19863 },
        { year: 1990, value: 56053, note: 'Record de la période en 1989 : 61 422.' },
        { year: 2000, value: 38747 },
        { year: 2010, value: 36931 },
        { year: 2020, value: 68963, note: 'Covid (101 841 en 2019).' },
        { year: 2025, value: 82926 },
      ],
      sources: [ASILE_1960, OFPRA_2002, INSEE_ASILE, DGEF_2025],
    },
    {
      key: 'nationalite',
      label: 'Acquisitions de la nationalité',
      unit: 'personnes devenues françaises dans l’année (tous modes)',
      unitShort: 'personnes devenues françaises',
      kind: 'count',
      caveat:
        'Aucun total comparable n’a été trouvé avant 1995. Les règles changent souvent : le pic de 1999-2000 vient en partie de la loi de 1998, qui permettait aux jeunes nés en France de devenir Français dès 13 ans.',
      points: [
        { year: 1995, value: 92410 },
        { year: 2000, value: 150025 },
        { year: 2010, value: 143261 },
        { year: 2020, value: 84864, note: 'Covid.' },
        { year: 2025, value: 98139, note: 'Dont 42 063 naturalisations par décret.' },
      ],
      sources: [INSEE_IMMIGRES_2005, INSEE_NATIONALITE],
    },
  ],
};
