/**
 * Lecture facile : les mêmes informations que les résumés des idées (issues.ts) et des candidats (candidates.json),
 * en phrases courtes et en mots courants, pour les primo-votants, les personnes qui lisent difficilement le français
 * ou qui préfèrent aller à l'essentiel. Affichées à la place des résumés quand l'option « Lecture facile » est activée.
 * À tenir à jour quand un résumé change (un test vérifie qu'aucune idée ni aucun candidat déclaré n'est oublié).
 */
export const EASY_ISSUES: Record<string, string> = {
  retraite_62:
    "Aujourd'hui, on part à la retraite vers 62 ou 63 ans. Une loi de 2023 voulait passer à 64 ans. Cette hausse est arrêtée jusqu'en 2028. Certains candidats veulent revenir à 62 ans, ou même 60 ans. D'autres veulent partir plus tard, vers 65 ans.",
  smic_hausse:
    "Le SMIC est le salaire le plus bas autorisé. C'est environ 1 430 € par mois pour un temps plein. La gauche veut l'augmenter beaucoup. La droite préfère baisser les cotisations, pour que le salaire sur la fiche de paie augmente sans coûter plus cher aux entreprises.",
  isf_retour:
    "L'ISF était un impôt payé chaque année par les personnes très riches. Il a été supprimé en 2018. Aujourd'hui, seul l'immobilier des plus riches est taxé. La gauche veut remettre l'ISF. Ses opposants pensent que des riches partiraient à l'étranger.",
  taxe_zucman:
    "C'est un impôt pour environ 1 800 familles très riches, qui ont plus de 100 millions d'euros. Elles devraient payer chaque année au moins 2 % de ce qu'elles possèdent. L'idée vient de l'économiste Gabriel Zucman. Elle a été votée par les députés en 2025, puis refusée par le Sénat.",
  baisse_depenses:
    "L'État français dépense plus qu'il ne gagne. Chaque année, il emprunte pour combler la différence. Sa dette est très grande. Tout le monde est d'accord : c'est un problème. Mais faut-il dépenser moins, ou faire payer plus d'impôts ?",
  baisse_impots_entreprises:
    "Depuis 2013, les entreprises paient moins d'impôts et de cotisations. La droite et les patrons veulent continuer à baisser. La gauche trouve que les entreprises reçoivent trop d'aides publiques sans rien donner en échange.",
  service_public_renfort:
    "Hôpitaux pleins, manque de médecins, manque de professeurs, justice lente : beaucoup de gens trouvent que les services publics vont mal. La gauche veut embaucher beaucoup de fonctionnaires. La droite et le centre préfèrent mieux organiser et utiliser le numérique.",
  '32h':
    "Aujourd'hui, la durée normale du travail est de 35 heures par semaine. Une partie de la gauche veut passer à 32 heures, souvent sur 4 jours, avec le même salaire. La droite veut au contraire que l'on puisse travailler plus.",
  protectionnisme:
    "Le protectionnisme, c'est taxer les produits qui viennent de l'étranger, pour protéger les entreprises françaises. Le RN, LFI et une partie de la droite sont pour. Les libéraux préfèrent le commerce libre entre les pays.",
  nucleaire:
    "Les centrales nucléaires produisent environ deux tiers de l'électricité en France. L'État a prévu de construire 6 nouveaux réacteurs. La plupart des candidats sont pour. LFI et les écologistes veulent sortir du nucléaire et miser sur le soleil et le vent.",
  voiture_thermique_2035:
    "L'Europe a décidé qu'à partir de 2035, on ne pourra plus vendre de voitures neuves à essence ou diesel. Le RN, Reconquête et LR veulent annuler cette règle. La gauche et le centre veulent la garder, avec plus ou moins de souplesse.",
  immigration_reduction:
    "Chaque année, environ 330 000 étrangers reçoivent un premier titre de séjour : pour étudier, rejoindre leur famille, travailler ou être protégés. La droite et l'extrême droite veulent beaucoup réduire ce nombre. La gauche parle surtout d'intégration et des besoins des entreprises. Le centre veut être ferme et humain.",
  referendum_immigration:
    "Un référendum, c'est quand tous les électeurs votent directement sur une question. Le RN, Reconquête et LR veulent un référendum sur l'immigration. Mais selon la plupart des juristes, la Constitution ne le permet pas aujourd'hui. Il faudrait d'abord la changer.",
  peines_plancher:
    "Une peine plancher oblige le juge à donner une peine minimum, par exemple pour quelqu'un qui recommence un délit. Elles ont existé de 2007 à 2014. La droite, l'extrême droite et une partie du centre veulent les remettre.",
  legalisation_cannabis:
    "En France, le cannabis est interdit et puni. Pourtant, beaucoup de gens en consomment. Une partie de la gauche et quelques libéraux veulent le rendre légal et contrôlé par l'État. Le RN, LR et la plupart du centre sont contre.",
  fin_de_vie:
    "Une loi de 2026 permet à certaines personnes très malades, en fin de vie, de demander une aide pour mourir. Elle doit s'appliquer à partir de janvier 2027. Faut-il la garder, l'élargir ou la supprimer ? Les avis sont partagés dans tous les partis.",
  uniforme_ecole:
    "Depuis 2024, une centaine d'écoles et de collèges testent une tenue identique pour tous les élèves. La droite et l'extrême droite veulent l'étendre à toutes les écoles. La gauche pense que ce n'est pas la solution aux vrais problèmes de l'école.",
  ric:
    "Le RIC permettrait aux citoyens de demander eux-mêmes un vote sur une loi, en signant une pétition. Les Gilets jaunes l'ont rendu célèbre en 2018. LFI et le RN sont pour. Le centre et LR sont plutôt contre.",
  proportionnelle:
    "Aujourd'hui, chaque circonscription élit un seul député, celui qui a le plus de voix. Avec la proportionnelle, chaque parti aurait un nombre de députés qui correspond à son nombre de voix dans tout le pays. Le RN, LFI, le MoDem et une partie de la gauche sont pour. LR est plutôt contre.",
  europe_federale:
    "Faut-il que les pays européens fassent plus de choses ensemble (défense, emprunts, industrie) ? Le centre, une partie de la gauche et les écologistes disent oui. Le RN et Reconquête veulent rendre plus de pouvoir à chaque pays. LFI veut changer les règles européennes actuelles.",
  sortie_ue_traites:
    "La France doit respecter les règles de l'Union européenne. Le RN veut que la loi française passe avant certaines règles européennes. LFI veut ne plus appliquer certaines règles sur le budget ou la concurrence. Le centre, LR et les socialistes veulent respecter les règles, quitte à les faire changer.",
  aide_ukraine:
    "La Russie a envahi l'Ukraine en 2022. Depuis, la France donne des armes à l'Ukraine et forme ses soldats. Le centre, LR, les socialistes et les écologistes soutiennent cette aide. Le RN la soutient avec des limites. LFI veut surtout des négociations. Reconquête est critique.",
};

export const EASY_CANDIDATES: Record<string, string> = {
  'marine-le-pen':
    "Ce que propose ce programme : donner la priorité aux Français pour certains droits, réduire beaucoup l'immigration, punir plus sévèrement. Et aussi : protéger les retraites et faire baisser le prix de l'énergie, tout en dépensant moins.",
  'jean-luc-melenchon':
    "Un programme à gauche de la gauche. Priorité : mieux partager les richesses, avec un SMIC plus haut, la retraite à 60 ans et plus d'impôts sur les grandes fortunes. Et aussi : organiser la transition écologique, changer la Constitution, accueillir plus largement les étrangers.",
  'david-lisnard':
    "Ce que propose ce programme : beaucoup réduire le rôle de l'État et le nombre de fonctionnaires, baisser les impôts, rendre les règles du travail plus souples. Et aussi : être très ferme sur l'immigration et la sécurité.",
  'raphael-glucksmann':
    "Un programme de gauche modérée, très pro-européen. Ce programme propose d'augmenter le SMIC et de taxer les plus grandes fortunes. Et aussi : investir pour l'écologie, faire plus de choses avec l'Europe, aider fortement l'Ukraine.",
  'edouard-philippe':
    "Un programme de centre droit : retraite à 65 ans, moins d'impôts pour les entreprises, temps de travail plus souple. Et aussi : réduire l'immigration, punir plus sévèrement, rester proche de l'Europe.",
  'gabriel-attal':
    "Un programme du centre. Pas de hausse d'impôts, et moins de dépenses. Une immigration choisie selon les besoins. Des peines plus sévères pour certains délits. Une Europe plus forte, et une ouverture sur les questions de société.",
  'bruno-retailleau':
    "Un programme de droite. Priorités : réduire l'immigration, rétablir l'ordre, une laïcité plus stricte. En économie : encourager le travail, baisser les impôts et les cotisations.",
  'eric-zemmour':
    "Un programme très à droite : réduire au maximum l'immigration et renvoyer des étrangers dans leur pays, faire passer la loi française avant la loi européenne, défendre les traditions. En économie : moins d'État en France, mais protéger les entreprises face à l'étranger.",
  'teddy-riner':
    "Une candidature venue du sport, pas de la politique, qui se dit « ni de droite ni de gauche ». Thèmes annoncés : réduire la dette, baisser les charges, assouplir les 35 heures, renforcer l'autorité. Le programme n'est pas encore publié.",
  'dominique-de-villepin':
    "Une candidature qui se réclame du général de Gaulle. Ce que propose ce programme : tenir le budget tout en faisant payer plus les plus aisés, faire davantage participer les citoyens aux décisions, une diplomatie indépendante, discuter avant de réformer.",
  'fabien-roussel':
    "Un programme communiste : retraite à 60 ans, semaine de 32 heures, l'État qui reprend de grandes entreprises et embauche beaucoup de fonctionnaires. Et aussi : soutien au nucléaire et à l'ordre républicain.",
  'nicolas-dupont-aignan':
    "Ce que propose ce programme : quitter l'Union européenne et l'espace Schengen, et protéger les entreprises de la concurrence étrangère. Et aussi : faire voter les citoyens plus souvent, chercher une paix négociée en Ukraine, être ferme sur l'immigration et la sécurité.",
};
