/**
 * Glossaire : les mots de la campagne, définis simplement et sans parti pris.
 * Affiché dans « Méthode & sources » (#/methode/glossaire) et proposé par la recherche du site.
 */
export interface GlossaryEntry {
  key: string;
  term: string;
  def: string;
  /** Mots-clés supplémentaires pour la recherche (sans accents). */
  words?: string;
}

export const GLOSSARY: GlossaryEntry[] = [
  {
    key: '49-3',
    term: 'Article 49.3',
    def: "Article de la Constitution qui permet au gouvernement de faire adopter un texte sans vote de l'Assemblée nationale, sauf si une motion de censure est votée dans les 24 heures qui suivent.",
    words: '49 3 quarante neuf trois',
  },
  {
    key: 'conseil-constitutionnel',
    term: 'Conseil constitutionnel',
    def: "Juge de la conformité des lois à la Constitution. Pour la présidentielle, il vérifie les parrainages, publie la liste officielle des candidats, contrôle le scrutin et proclame les résultats.",
  },
  {
    key: 'deficit',
    term: 'Déficit public',
    def: "Écart, sur une année, entre les dépenses et les recettes de l'ensemble des administrations publiques (État, collectivités, Sécurité sociale). Les règles européennes fixent un plafond de 3 % du PIB.",
  },
  {
    key: 'dette',
    term: 'Dette publique',
    def: "Somme accumulée des emprunts des administrations publiques, souvent rapportée au PIB. Chaque année de déficit l'augmente. Les règles européennes fixent une référence de 60 % du PIB.",
  },
  {
    key: 'intention-de-vote',
    term: 'Intention de vote',
    def: "Part des personnes interrogées par un sondage qui déclarent vouloir voter pour un candidat, calculée sur celles qui expriment un choix. C'est une photographie à un moment donné, pas une prévision du résultat.",
  },
  {
    key: 'marge-erreur',
    term: "Marge d'erreur",
    def: "Incertitude liée au fait d'interroger un échantillon plutôt que tous les électeurs : sur 1 000 personnes, un score de 20 % est connu à environ ± 2,5 points. Deux candidats séparés de moins que cette marge ne sont pas départagés.",
    words: 'incertitude echantillon sondage',
  },
  {
    key: 'isf',
    term: 'ISF / IFI',
    def: "L'impôt de solidarité sur la fortune (ISF) portait sur l'ensemble du patrimoine net au-delà de 1,3 million d'euros. Il a été remplacé en 2018 par l'impôt sur la fortune immobilière (IFI), qui ne taxe plus que l'immobilier.",
    words: 'impot fortune patrimoine',
  },
  {
    key: 'flat-tax',
    term: 'Flat tax (PFU)',
    def: "Prélèvement forfaitaire unique créé en 2018 sur les revenus du capital (dividendes, intérêts, plus-values) : un taux global de 30 % à sa création, impôt sur le revenu et prélèvements sociaux compris, au lieu du barème progressif.",
    words: 'pfu prelevement forfaitaire capital dividendes',
  },
  {
    key: 'taxe-zucman',
    term: 'Taxe Zucman',
    def: "Impôt plancher proposé par l'économiste Gabriel Zucman : les foyers dont le patrimoine dépasse 100 millions d'euros paieraient au moins 2 % de ce patrimoine par an, tous impôts confondus.",
    words: 'milliardaires patrimoine impot plancher',
  },
  {
    key: 'smic',
    term: 'SMIC',
    def: "Salaire minimum interprofessionnel de croissance : salaire horaire en dessous duquel aucun salarié ne peut être payé. Il est revalorisé au moins chaque 1er janvier selon l'inflation et l'évolution des salaires, et le gouvernement peut décider d'un « coup de pouce ».",
    words: 'salaire minimum',
  },
  {
    key: 'repartition-capitalisation',
    term: 'Répartition / capitalisation',
    def: "Dans un système par répartition (le principal en France), les cotisations des actifs paient les pensions des retraités du moment. Par capitalisation, chacun épargne pour sa propre retraite, placée sur les marchés.",
    words: 'retraite retraites pensions cotisations',
  },
  {
    key: 'proportionnelle',
    term: 'Proportionnelle',
    def: "Mode de scrutin où les sièges sont répartis entre les listes selon leur part des voix. Les députés sont aujourd'hui élus au scrutin majoritaire à deux tours, circonscription par circonscription (la proportionnelle n'a servi qu'en 1986).",
    words: 'mode de scrutin legislatives',
  },
  {
    key: 'ric',
    term: 'RIC (référendum d’initiative citoyenne)',
    def: "Référendum déclenché par une pétition de citoyens, sans passer par le président ni le Parlement : pour proposer ou abroger une loi, et selon les versions révoquer un élu ou modifier la Constitution. Il n'existe pas en France.",
    words: 'referendum initiative citoyenne',
  },
  {
    key: 'rip',
    term: 'RIP (référendum d’initiative partagée)',
    def: "Seule forme de référendum d'initiative non présidentielle prévue par la Constitution depuis 2008 : il faut une proposition signée par un cinquième des parlementaires, puis le soutien d'un dixième des électeurs inscrits.",
    words: 'referendum initiative partagee',
  },
  {
    key: 'parrainages',
    term: 'Parrainages',
    def: "Pour être candidat à la présidentielle, il faut au moins 500 signatures d'élus (maires, parlementaires, conseillers départementaux et régionaux…) venant d'au moins 30 départements ou collectivités d'outre-mer, sans plus d'un dixième d'entre elles dans le même.",
    words: 'signatures 500 candidature',
  },
  {
    key: 'second-tour',
    term: 'Second tour',
    def: "Si aucun candidat n'obtient plus de la moitié des suffrages exprimés au premier tour, les deux candidats arrivés en tête s'affrontent deux semaines plus tard. Celui qui obtient le plus de voix est élu.",
    words: 'deuxieme tour duel',
  },
  {
    key: 'vote-blanc',
    term: 'Vote blanc',
    def: "Bulletin vide ou enveloppe sans bulletin. Depuis 2014, les votes blancs sont comptés à part, mais ils ne font pas partie des suffrages exprimés : ils ne changent pas le pourcentage des candidats.",
    words: 'blanc nul abstention',
  },
  {
    key: 'procuration',
    term: 'Procuration',
    def: "Permet de confier son vote à un autre électeur, qui vote à sa place. Elle se demande en ligne (maprocuration.gouv.fr) puis se valide en commissariat ou en gendarmerie, ou directement sur place.",
    words: 'voter absent mandataire',
  },
  {
    key: 'peines-plancher',
    term: 'Peines plancher',
    def: "Peines minimales que le juge doit prononcer, sauf décision motivée, notamment en cas de récidive. Appliquées en France de 2007 à 2014.",
    words: 'justice recidive prison',
  },
  {
    key: 'priorite-nationale',
    term: 'Priorité nationale',
    def: "Principe consistant à réserver aux citoyens français, ou à leur accorder en premier, certains droits (emploi, logement social, prestations). Sa mise en œuvre poserait des questions de conformité à la Constitution et aux traités.",
    words: 'preference nationale etrangers',
  },
];
