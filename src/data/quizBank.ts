import { ISSUES } from './issues';

/**
 * Banque de questions du quiz.
 *
 * Chaque question mesure l'un des sujets de `issues.ts`, sous un angle différent.
 * `polarity` dit dans quel sens elle tire :
 *  - +1 : être d'accord revient à être d'accord avec l'affirmation de référence du sujet ;
 *  - -1 : être d'accord revient à la rejeter (formulation inversée).
 * Les positions des candidats restent ainsi celles de la fiche du sujet, quelle que soit la question posée.
 */
export interface QuizQuestion {
  id: string;
  issue: string;
  statement: string;
  polarity: 1 | -1;
}

const VARIANTS: Record<string, { statement: string; polarity: 1 | -1 }[]> = {
  retraite_62: [
    { statement: "Il faudra un jour reculer l'âge de départ à 64 ans ou plus pour financer les retraites.", polarity: -1 },
    {
      statement: "Mieux vaut augmenter les cotisations (ou taxer davantage le capital) que travailler plus longtemps.",
      polarity: 1,
    },
    { statement: "Avec l'allongement de l'espérance de vie, il est normal de partir à la retraite plus tard.", polarity: -1 },
  ],
  smic_hausse: [
    { statement: 'Une forte hausse du SMIC détruirait des emplois peu qualifiés : il faut rester prudent.', polarity: -1 },
    { statement: "Le salaire minimum devrait augmenter plus vite que l'inflation, avec des « coups de pouce » réguliers.", polarity: 1 },
    {
      statement: 'Pour augmenter les bas salaires, mieux vaut baisser les cotisations que relever le SMIC.',
      polarity: -1,
    },
  ],
  isf_retour: [
    { statement: "La suppression de l'ISF en 2018 a été une erreur.", polarity: 1 },
    { statement: "Un impôt annuel sur la fortune fait fuir les contribuables aisés et leurs capitaux.", polarity: -1 },
    { statement: "Les grands patrimoines, et pas seulement l'immobilier, devraient être taxés chaque année.", polarity: 1 },
  ],
  taxe_zucman: [
    {
      statement: "Les milliardaires paient proportionnellement moins d'impôts que la classe moyenne, et cela doit changer.",
      polarity: 1,
    },
    {
      statement: "Taxer chaque année les patrimoines professionnels risque de pousser les fondateurs d'entreprises à partir.",
      polarity: -1,
    },
    { statement: 'Les très grandes fortunes doivent contribuer davantage au redressement des comptes publics.', polarity: 1 },
  ],
  baisse_depenses: [
    { statement: "Pour réduire le déficit, il faut d'abord couper dans les dépenses plutôt qu'augmenter les impôts.", polarity: 1 },
    {
      statement: "Réduire la dépense publique fragiliserait les services publics et la protection sociale : ce n'est pas la solution.",
      polarity: -1,
    },
    { statement: "L'État dépense trop et mal : il faut un plan d'économies de plusieurs dizaines de milliards.", polarity: 1 },
  ],
  baisse_impots_entreprises: [
    {
      statement: 'Les aides publiques aux entreprises devraient être réduites ou conditionnées à des engagements (emploi, salaires).',
      polarity: -1,
    },
    { statement: 'Les impôts de production pénalisent nos usines : il faut continuer à les supprimer.', polarity: 1 },
    { statement: 'Les entreprises françaises paient trop de charges par rapport à leurs voisines européennes.', polarity: 1 },
  ],
  service_public_renfort: [
    { statement: "Il y a trop de fonctionnaires en France : il faut en réduire le nombre.", polarity: -1 },
    { statement: "Les problèmes de l'hôpital et de l'école viennent d'abord d'un manque de personnel.", polarity: 1 },
    {
      statement: 'Les services publics ont surtout besoin d’être mieux organisés, pas de plus d’agents.',
      polarity: -1,
    },
  ],
  '32h': [
    { statement: 'Les Français devraient travailler plus, par exemple en assouplissant les 35 heures.', polarity: -1 },
    { statement: 'La semaine de 4 jours sans baisse de salaire devrait devenir la norme.', polarity: 1 },
    { statement: 'Réduire le temps de travail permet de mieux partager l’emploi et d’améliorer la santé des salariés.', polarity: 1 },
  ],
  protectionnisme: [
    { statement: 'Le libre-échange profite globalement aux consommateurs et aux entreprises françaises.', polarity: -1 },
    { statement: "La France doit s'opposer à l'accord de libre-échange entre l'Union européenne et le Mercosur.", polarity: 1 },
    {
      statement: "Il faut privilégier les produits fabriqués en France ou en Europe dans les achats publics, quitte à payer plus cher.",
      polarity: 1,
    },
  ],
  nucleaire: [
    { statement: 'La France devrait sortir progressivement du nucléaire au profit des énergies renouvelables.', polarity: -1 },
    { statement: 'Le nucléaire est la meilleure solution pour avoir une électricité décarbonée et souveraine.', polarity: 1 },
    { statement: 'Les risques et les déchets du nucléaire sont trop lourds pour construire de nouveaux réacteurs.', polarity: -1 },
  ],
  voiture_thermique_2035: [
    { statement: "L'interdiction des voitures thermiques neuves en 2035 doit être abandonnée ou repoussée.", polarity: -1 },
    { statement: 'La transition vers la voiture électrique doit se poursuivre au rythme prévu, même si elle est exigeante.', polarity: 1 },
    { statement: 'Imposer la voiture électrique pénalise les ménages modestes et les zones rurales.', polarity: -1 },
  ],
  immigration_reduction: [
    { statement: "La France a besoin de l'immigration pour faire tourner certains secteurs (santé, BTP, restauration).", polarity: -1 },
    { statement: 'Il faut fortement restreindre le regroupement familial.', polarity: 1 },
    { statement: "Le niveau actuel d'immigration en France est trop élevé.", polarity: 1 },
  ],
  referendum_immigration: [
    { statement: "Sur l'immigration, c'est aux Français de trancher directement par leur vote.", polarity: 1 },
    {
      statement: "La politique migratoire doit être décidée par le Parlement, pas par référendum.",
      polarity: -1,
    },
    {
      statement: "Il faudrait réviser la Constitution pour permettre un référendum sur l'immigration.",
      polarity: 1,
    },
  ],
  peines_plancher: [
    { statement: 'Les juges doivent rester libres de fixer la peine au cas par cas.', polarity: -1 },
    { statement: 'La justice est trop laxiste avec les récidivistes.', polarity: 1 },
    { statement: "Les agressions contre les policiers, les soignants ou les enseignants doivent entraîner une peine minimale automatique.", polarity: 1 },
  ],
  legalisation_cannabis: [
    { statement: 'La prohibition du cannabis a échoué : il vaut mieux encadrer sa vente.', polarity: 1 },
    { statement: 'Légaliser le cannabis banaliserait une drogue dangereuse, surtout pour les jeunes.', polarity: -1 },
    { statement: "L'usage personnel de cannabis devrait au moins être dépénalisé.", polarity: 1 },
  ],
  fin_de_vie: [
    { statement: "La loi sur l'aide à mourir va trop loin et devrait être abrogée.", polarity: -1 },
    { statement: "Une personne atteinte d'une maladie incurable doit pouvoir choisir le moment de sa mort.", polarity: 1 },
    { statement: "Il faudrait développer les soins palliatifs plutôt qu'autoriser l'aide à mourir.", polarity: -1 },
  ],
  uniforme_ecole: [
    { statement: "L'uniforme à l'école est une mesure symbolique qui ne règle pas les vrais problèmes.", polarity: -1 },
    { statement: "Une tenue commune à l'école réduirait les inégalités visibles et les tensions entre élèves.", polarity: 1 },
    { statement: "Le choix de l'uniforme devrait revenir à chaque établissement, pas à l'État.", polarity: -1 },
  ],
  ric: [
    { statement: 'Les citoyens devraient pouvoir abroger une loi par référendum, à partir d’un nombre suffisant de signatures.', polarity: 1 },
    { statement: 'La démocratie représentative suffit : multiplier les référendums affaiblirait le Parlement.', polarity: -1 },
    { statement: 'Les Français devraient être consultés directement plus souvent sur les grandes décisions.', polarity: 1 },
  ],
  proportionnelle: [
    { statement: "Le scrutin majoritaire actuel est préférable car il dégage des majorités claires.", polarity: -1 },
    { statement: "L'Assemblée nationale devrait refléter fidèlement le score de chaque parti.", polarity: 1 },
    { statement: 'La proportionnelle rendrait la France ingouvernable.', polarity: -1 },
  ],
  europe_federale: [
    { statement: "L'Union européenne devrait se doter d'une véritable défense commune.", polarity: 1 },
    { statement: "L'Europe a déjà trop de pouvoirs : il faut rendre des compétences aux États.", polarity: -1 },
    { statement: "L'Union européenne devrait pouvoir emprunter en commun pour investir (industrie, transition, défense).", polarity: 1 },
  ],
  sortie_ue_traites: [
    { statement: 'La France doit respecter les traités européens, quitte à négocier pour les faire évoluer.', polarity: -1 },
    { statement: 'Le droit français doit primer sur le droit européen.', polarity: 1 },
    { statement: "La France devrait pouvoir ignorer les règles budgétaires européennes si elle le juge nécessaire.", polarity: 1 },
  ],
  aide_ukraine: [
    { statement: "La France en fait trop pour l'Ukraine : il faut privilégier une négociation rapide avec la Russie.", polarity: -1 },
    { statement: "Soutenir l'Ukraine, c'est défendre la sécurité de l'Europe.", polarity: 1 },
    { statement: 'La France devrait livrer à l’Ukraine des armes à longue portée.', polarity: 1 },
  ],
};

export const QUESTIONS: QuizQuestion[] = ISSUES.flatMap((is) => [
  { id: `${is.key}#0`, issue: is.key, statement: is.statement, polarity: 1 as const },
  ...(VARIANTS[is.key] ?? []).map((v, i) => ({ id: `${is.key}#${i + 1}`, issue: is.key, ...v })),
]);

export const QUESTION_BY_ID: Record<string, QuizQuestion> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
