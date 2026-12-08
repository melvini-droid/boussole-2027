import type { Issue } from '../types';

/**
 * Les grands thèmes de la campagne.
 * Chaque thème sert à la fois :
 *  - de question dans le quiz (statement),
 *  - de fiche « Comprendre » (summary, how, pros, cons, figures),
 *  - de fiche « Ça a déjà été fait ? » (precedents).
 *
 * Les arguments sont présentés tels que les défendent leurs partisans / opposants,
 * sans prise de position. Les chiffres sont des ordres de grandeur publics (sources indiquées).
 */
export const ISSUES: Issue[] = [
  // ───────────────────────── ÉCONOMIE & SOCIAL ─────────────────────────
  {
    key: 'retraite_62',
    theme: 'Retraites',
    title: 'Retour de la retraite à 62 ans (ou moins)',
    statement: "Il faut ramener l'âge légal de départ à la retraite à 62 ans ou moins.",
    eco: -1,
    soc: 0,
    summary:
      "L'âge légal est passé de 60 à 62 ans (réforme de 2010) puis devait atteindre 64 ans (réforme de 2023). Fin 2025, la hausse a été suspendue jusqu'en 2028. Certains candidats veulent revenir à 62 ans, voire 60 ans ; d'autres veulent aller plus loin vers 65 ans ou un système par points/capitalisation.",
    how:
      "Le système français fonctionne par répartition : les cotisations des actifs paient les pensions des retraités. Avec l'allongement de l'espérance de vie, il y a moins d'actifs par retraité (environ 1,7 aujourd'hui contre 4 dans les années 1960). Pour équilibrer, on peut jouer sur trois leviers : l'âge de départ, le niveau des cotisations, ou le niveau des pensions.",
    pros: [
      "Justice sociale : les métiers pénibles et les ouvriers ont une espérance de vie (et en bonne santé) plus courte.",
      "Libère des postes pour les jeunes (argument débattu par les économistes).",
      "Les seniors de 60-64 ans ont souvent du mal à rester en emploi : reculer l'âge les fait basculer vers le chômage ou les minima sociaux.",
      "Peut être financé par d'autres leviers : hausse des cotisations, mise à contribution du capital.",
    ],
    cons: [
      "Coût élevé : chaque année d'âge en moins coûte de l'ordre de 10 à 20 Md€ par an selon les estimations.",
      "Le déséquilibre démographique s'aggrave : moins d'actifs pour financer plus de retraités.",
      "La quasi-totalité des pays européens ont relevé l'âge (Allemagne → 67 ans, Italie 67 ans, Espagne → 67 ans).",
      "Hausse des cotisations = baisse du salaire net ou du coût du travail plus élevé.",
    ],
    figures: [
      { label: 'Dépenses de retraite', value: '≈ 14 % du PIB (parmi les plus élevées de l’OCDE)' },
      { label: 'Ratio cotisants / retraités', value: '≈ 1,7 (contre 4 en 1960)' },
      { label: 'Âge moyen effectif de départ', value: '≈ 62,8 ans' },
    ],
    precedents: [
      {
        title: 'Retraite à 60 ans (ordonnance Mitterrand)',
        where: 'France',
        when: '1982',
        what: "Abaissement de l'âge légal de 65 à 60 ans avec 37,5 annuités.",
        outcome: 'mitigé',
        result:
          "Grande avancée sociale pour les carrières longues, mais a contribué aux déficits chroniques qui ont conduit à toutes les réformes suivantes (1993, 2003, 2010, 2014, 2023).",
      },
      {
        title: '« Quota 100 »',
        where: 'Italie',
        when: '2019-2021',
        what: 'Départ possible dès 62 ans avec 38 ans de cotisations.',
        outcome: 'échec',
        result:
          "Moins de bénéficiaires que prévu, coût important, et très peu de remplacement des seniors partis par des jeunes (études de l'INPS). Dispositif non reconduit.",
      },
      {
        title: 'Réforme de 2023 puis suspension',
        where: 'France',
        when: '2023-2025',
        what: "Recul progressif de l'âge à 64 ans, adopté via le 49.3, puis suspendu fin 2025 (budget de la Sécurité sociale 2026) jusqu'au 1er janvier 2028.",
        outcome: 'en cours',
        result:
          "La question est donc renvoyée à l'élection de 2027 : le prochain président devra trancher.",
      },
    ],
  },
  {
    key: 'smic_hausse',
    theme: 'Travail & salaires',
    title: 'Forte hausse du SMIC',
    statement: 'Il faut augmenter fortement le SMIC (par exemple à 1 600 € net ou plus).',
    eco: -1,
    soc: 0,
    summary:
      "Le SMIC est le salaire minimum légal (≈ 1 430 € net mensuels en 2025 pour un temps plein). Il est revalorisé chaque 1er janvier selon l'inflation et le salaire des ouvriers, plus d'éventuels « coups de pouce ». La gauche propose des hausses fortes ; la droite préfère baisser les cotisations pour augmenter le net sans alourdir le coût du travail.",
    how:
      "Une hausse du SMIC augmente directement le salaire d'environ 17 % des salariés, et pousse les salaires juste au-dessus (effet de « diffusion »). Mais en France, les exonérations de cotisations sont concentrées sur les bas salaires : plus le SMIC monte, plus l'État compense cher, et plus les salaires se « tassent » autour du minimum.",
    pros: [
      "Améliore le pouvoir d'achat des plus modestes, qui consomment l'essentiel de leur revenu (soutien à la demande).",
      "Rend le travail plus attractif par rapport aux aides sociales.",
      "Les hausses récentes en Allemagne, au Royaume-Uni ou en Espagne n'ont pas provoqué les destructions d'emplois redoutées.",
    ],
    cons: [
      "Risque pour l'emploi peu qualifié et pour les petites entreprises à faibles marges.",
      "Le SMIC français est déjà élevé par rapport au salaire médian (≈ 60 %), l'un des ratios les plus hauts de l'OCDE.",
      "Effet « trappe à bas salaires » : écrasement de la hiérarchie des salaires.",
      "Peut alimenter l'inflation si la hausse est généralisée.",
    ],
    figures: [
      { label: 'SMIC net temps plein (2025)', value: '≈ 1 430 €' },
      { label: 'Salariés concernés', value: '≈ 17 % des salariés du privé' },
      { label: 'SMIC / salaire médian', value: '≈ 60 %' },
    ],
    precedents: [
      {
        title: 'Hausse de 22 % du salaire minimum',
        where: 'Espagne',
        when: '2019',
        what: 'Le salaire minimum passe de 736 € à 900 € (sur 14 mois), puis continue de monter jusqu’à 1 184 € en 2025.',
        outcome: 'mitigé',
        result:
          "Effets sur l'emploi limités et débattus (la Banque d'Espagne a estimé un léger frein à l'embauche des moins qualifiés, d'autres études aucun effet). L'emploi total a fortement progressé ensuite.",
      },
      {
        title: 'Création puis hausse du salaire minimum',
        where: 'Allemagne',
        when: '2015 et 2022',
        what: "Création d'un salaire minimum (8,50 €/h) en 2015, porté à 12 €/h en 2022 (+22 % d'un coup).",
        outcome: 'succès',
        result:
          "Les destructions d'emplois annoncées (jusqu'à 900 000) ne se sont pas produites ; les bas salaires ont progressé. Certains « mini-jobs » ont été convertis en emplois classiques.",
      },
      {
        title: 'Accords de Grenelle',
        where: 'France',
        when: '1968',
        what: 'Hausse de 35 % du SMIG après Mai 68.',
        outcome: 'mitigé',
        result:
          "Gain de pouvoir d'achat réel, mais en partie absorbé par l'inflation et suivi d'une dévaluation du franc en 1969.",
      },
    ],
  },
  {
    key: 'isf_retour',
    theme: 'Fiscalité',
    title: "Rétablir l'ISF (impôt sur la fortune)",
    statement: "Il faut rétablir l'impôt sur la fortune (ISF).",
    eco: -1,
    soc: 0,
    summary:
      "L'ISF taxait chaque année le patrimoine net des ménages au-delà de 1,3 M€. Il a été remplacé en 2018 par l'IFI, qui ne taxe plus que l'immobilier. Le rétablir est une demande récurrente de la gauche et d'une partie de l'opinion ; ses opposants y voient une incitation à l'exil fiscal.",
    how:
      "Chaque année, le contribuable déclare la valeur de son patrimoine (immobilier, actions, placements…) et paie un pourcentage progressif (de 0,5 % à 1,5 % sous l'ancien ISF). L'IFI actuel rapporte environ 2 Md€, l'ancien ISF en rapportait environ 4 à 5 Md€.",
    pros: [
      "Corrige la forte concentration du patrimoine (les 10 % les plus riches détiennent environ la moitié du patrimoine).",
      "Recettes supplémentaires de plusieurs milliards d'euros.",
      "Symbole de justice fiscale, surtout dans un contexte d'efforts demandés à tous.",
      "Les évaluations n'ont pas démontré que sa suppression ait relancé l'investissement productif.",
    ],
    cons: [
      "Incite les plus fortunés à partir à l'étranger (exil fiscal), ce qui fait perdre d'autres impôts.",
      "Pèse sur les entrepreneurs dont le patrimoine est investi dans leur entreprise.",
      "La plupart des pays européens l'ont abandonné (une douzaine dans les années 1990, 3 aujourd'hui).",
      "Rendement relativement faible au regard du débat qu'il suscite.",
    ],
    figures: [
      { label: 'Recettes ISF (2017)', value: '≈ 4 à 5 Md€' },
      { label: 'Recettes IFI', value: '≈ 2 Md€' },
      { label: 'Pays européens avec un impôt sur la fortune', value: 'Espagne, Norvège, Suisse' },
    ],
    precedents: [
      {
        title: 'Impôt sur les grandes fortunes → ISF → IFI',
        where: 'France',
        when: '1982-2018',
        what: 'IGF créé en 1982, supprimé en 1986, recréé en 1989 (ISF), remplacé en 2018 par l’IFI.',
        outcome: 'débattu',
        result:
          "Le comité d'évaluation (France Stratégie) constate après 2018 une forte hausse des dividendes versés aux plus aisés et moins de départs à l'étranger, mais pas d'effet démontré sur l'investissement des entreprises.",
        source: 'https://www.strategie.gouv.fr/',
      },
      {
        title: 'Hausse de l’impôt sur la fortune',
        where: 'Norvège',
        when: '2022',
        what: 'Relèvement du taux de 0,85 % à 1,1 % pour les plus grosses fortunes.',
        outcome: 'mitigé',
        result:
          "Départ médiatisé de dizaines de grandes fortunes vers la Suisse ; les recettes ont tout de même progressé. Le débat sur l'efficacité reste vif.",
      },
    ],
  },
  {
    key: 'taxe_zucman',
    theme: 'Fiscalité',
    title: 'Taxe Zucman (2 % sur les patrimoines > 100 M€)',
    statement:
      'Les patrimoines de plus de 100 millions d’euros devraient payer un impôt minimum de 2 % par an (« taxe Zucman »).',
    eco: -1,
    soc: 0,
    summary:
      "Proposée par l'économiste Gabriel Zucman, cette taxe vise environ 1 800 foyers. Ils devraient payer au minimum 2 % de leur patrimoine par an en impôts (tous impôts confondus). Adoptée par l'Assemblée en février 2025, rejetée par le Sénat, elle a dominé le débat budgétaire de l'automne 2025.",
    how:
      "Si l'ensemble des impôts payés par un milliardaire (impôt sur le revenu, etc.) représente moins de 2 % de son patrimoine, il paie la différence. L'idée est que les très grandes fortunes, détenues en actions via des holdings, paient proportionnellement moins d'impôts que la classe moyenne.",
    pros: [
      "Les milliardaires ont un taux d'imposition effectif inférieur à celui des classes moyennes (selon l'Institut des politiques publiques).",
      "Rendement potentiellement élevé : 15 à 25 Md€ selon Zucman (estimations plus basses chez d'autres économistes).",
      "Ne touche qu'une infime minorité de foyers.",
      "Comporte un dispositif anti-exil (taxation pendant plusieurs années après le départ).",
    ],
    cons: [
      "Patrimoine souvent constitué d'actions non cotées ou d'entreprises : risque de devoir vendre des parts, voire de perdre le contrôle d'entreprises françaises.",
      "Rendement incertain : départs, optimisation, valorisation difficile.",
      "Risque constitutionnel (caractère confiscatoire) soulevé par plusieurs juristes.",
      "Signal négatif pour l'attractivité et les entrepreneurs.",
    ],
    figures: [
      { label: 'Foyers concernés', value: '≈ 1 800' },
      { label: 'Recettes estimées', value: 'de ≈ 5 à 25 Md€/an selon les études' },
      { label: 'Taux effectif des milliardaires (IPP)', value: '≈ 0,3 % de leur patrimoine… ou ≈ 27 % de leurs revenus économiques' },
    ],
    precedents: [
      {
        title: 'Taxe à 75 %',
        where: 'France',
        when: '2013-2014',
        what: 'Taxe exceptionnelle sur les salaires au-delà de 1 M€, payée par les entreprises.',
        outcome: 'échec',
        result:
          "A rapporté environ 420 M€ en deux ans, a suscité des départs médiatisés, et a été abandonnée dès 2015.",
      },
      {
        title: 'Impôt sur la fortune cantonal',
        where: 'Suisse',
        when: 'Depuis le XIXᵉ siècle',
        what: 'Impôt annuel sur le patrimoine, à taux faible (souvent < 1 %), sans plafond pour les très grandes fortunes.',
        outcome: 'succès',
        result:
          "Fonctionne de façon stable et rapporte plus (en % du PIB) que l'ancien ISF français, avec des taux plus bas mais une assiette large.",
      },
      {
        title: 'Déclaration du G20 de Rio',
        where: 'International',
        when: '2024',
        what: "Les pays du G20 s'engagent à « coopérer » pour taxer efficacement les ultra-riches, sur la base d'un rapport de Zucman.",
        outcome: 'en cours',
        result: 'Engagement politique sans mécanisme contraignant à ce stade.',
      },
    ],
  },
  {
    key: 'baisse_depenses',
    theme: 'Finances publiques',
    title: 'Forte baisse des dépenses publiques',
    statement: 'Il faut réduire fortement les dépenses publiques pour redresser les comptes du pays.',
    eco: 1,
    soc: 0,
    summary:
      "La France a la dépense publique la plus élevée de l'OCDE (≈ 57 % du PIB), un déficit autour de 5 % du PIB et une dette d'environ 115 % du PIB. Les agences de notation ont dégradé la note de la France en 2025. Tout le monde s'accorde sur le problème, pas sur la solution : réduire les dépenses ou augmenter les impôts ?",
    how:
      "Les dépenses publiques regroupent l'État, la Sécurité sociale (retraites, santé : plus de la moitié) et les collectivités. Les réduire passe par : moins de fonctionnaires, moindre indexation des prestations, réformes des retraites/santé, baisse des aides aux entreprises, suppression d'agences…",
    pros: [
      "La charge de la dette (intérêts) dépasse 60 Md€ par an et devient l'un des premiers postes de dépense.",
      "Éviter une crise de confiance des marchés (taux d'intérêt plus élevés que l'Espagne ou le Portugal en 2025).",
      "Les prélèvements obligatoires sont déjà les plus élevés d'Europe : augmenter encore les impôts serait contre-productif.",
      "Des pays comme le Canada ou la Suède ont réussi à redresser leurs comptes dans les années 1990.",
    ],
    cons: [
      "Une austérité trop rapide peut provoquer une récession et finalement aggraver la dette (cas de la Grèce).",
      "Risque de dégrader les services publics (hôpital, école, justice) déjà sous tension.",
      "Une grande partie des dépenses sont des transferts (retraites, santé) difficiles à réduire sans toucher le pouvoir d'achat.",
      "Les plus modestes dépendent davantage des services publics.",
    ],
    figures: [
      { label: 'Dépense publique', value: '≈ 57 % du PIB' },
      { label: 'Dette publique', value: '≈ 115 % du PIB (≈ 3 400 Md€)' },
      { label: 'Déficit 2025', value: '≈ 5,4 % du PIB' },
    ],
    precedents: [
      {
        title: 'Programme de redressement de Paul Martin',
        where: 'Canada',
        when: '1995-1998',
        what: 'Baisse des dépenses fédérales de près de 10 % en deux ans, revue systématique des programmes.',
        outcome: 'succès',
        result:
          "Retour à l'équilibre dès 1997-98 et baisse durable de la dette, avec une croissance soutenue — aidée par un contexte favorable (boom américain, baisse des taux, dollar canadien faible).",
      },
      {
        title: 'Austérité sous programme d’aide',
        where: 'Grèce',
        when: '2010-2018',
        what: 'Coupes massives (salaires, pensions, services publics) imposées en échange de prêts européens.',
        outcome: 'échec',
        result:
          "PIB en baisse d'environ 25 %, chômage à 27 %, dette rapportée au PIB qui a continué de monter pendant des années. Le FMI a reconnu avoir sous-estimé l'effet récessif.",
      },
      {
        title: 'RGPP (non-remplacement d’un fonctionnaire sur deux)',
        where: 'France',
        when: '2007-2012',
        what: "Révision générale des politiques publiques : ≈ 150 000 postes d'État supprimés.",
        outcome: 'mitigé',
        result:
          "Économies réelles mais modestes (≈ 12 Md€ selon la Cour des comptes), en partie reversées aux agents ; effets jugés désordonnés sur certains services.",
      },
    ],
  },
  {
    key: 'baisse_impots_entreprises',
    theme: 'Fiscalité',
    title: 'Baisser les impôts et charges des entreprises',
    statement:
      'Il faut baisser les impôts et les cotisations des entreprises pour soutenir l’emploi et la compétitivité.',
    eco: 1,
    soc: 0,
    summary:
      "Depuis 2013 (CICE), la France a fortement réduit la fiscalité des entreprises : impôt sur les sociétés ramené de 33 % à 25 %, baisse des impôts de production, allègements de cotisations. Le patronat et la droite veulent poursuivre ; la gauche dénonce ≈ 200 Md€/an d'aides publiques aux entreprises sans contreparties suffisantes.",
    how:
      "Les entreprises paient l'impôt sur les sociétés (sur leurs bénéfices), des impôts de production (sur leur activité, quels que soient leurs bénéfices) et des cotisations sociales (sur les salaires). Baisser ces prélèvements réduit le coût du travail et augmente les marges, qui peuvent être investies, distribuées ou servir à baisser les prix.",
    pros: [
      "Les impôts de production français restent parmi les plus élevés d'Europe et pénalisent l'industrie.",
      "Améliore la compétitivité face à l'Allemagne, l'Espagne ou l'Italie.",
      "Les baisses de charges sur les bas salaires ont soutenu l'emploi peu qualifié.",
      "Attire les investissements étrangers (la France est n°1 en Europe pour le nombre de projets depuis plusieurs années).",
    ],
    cons: [
      "Coût très élevé pour les finances publiques (le CICE coûtait ≈ 20 Md€/an).",
      "Effets sur l'emploi jugés modestes au regard du coût (100 000 à 160 000 emplois pour le CICE).",
      "Une partie des gains va aux dividendes plutôt qu'aux salaires ou à l'investissement.",
      "Course au moins-disant fiscal entre pays.",
    ],
    figures: [
      { label: "Taux d'impôt sur les sociétés", value: '25 % (33,3 % en 2017)' },
      { label: 'Aides publiques aux entreprises', value: '≈ 200 Md€/an (rapport sénatorial 2025, définition large)' },
    ],
    precedents: [
      {
        title: 'CICE (crédit d’impôt compétitivité emploi)',
        where: 'France',
        when: '2013-2019',
        what: 'Crédit d’impôt égal à 4 puis 6 % de la masse salariale sous 2,5 SMIC, transformé en baisse de cotisations en 2019.',
        outcome: 'mitigé',
        result:
          "Selon France Stratégie : 100 000 à 160 000 emplois créés ou sauvegardés, pour un coût d'environ 18 Md€/an. Amélioration des marges, effet faible sur l'investissement et l'export.",
        source: 'https://www.strategie.gouv.fr/',
      },
      {
        title: 'Impôt sur les sociétés à 12,5 %',
        where: 'Irlande',
        when: 'Depuis 2003',
        what: 'Un des taux les plus bas d’Europe pour attirer les multinationales.',
        outcome: 'mitigé',
        result:
          "Afflux massif de sièges européens (Apple, Google…) et forte croissance, mais forte dépendance à quelques multinationales et accusations de concurrence fiscale déloyale. Taux minimum mondial de 15 % adopté en 2021 (OCDE).",
      },
      {
        title: 'Baisse de l’impôt fédéral à 21 % (TCJA)',
        where: 'États-Unis',
        when: '2017',
        what: 'Impôt sur les sociétés ramené de 35 % à 21 %.',
        outcome: 'mitigé',
        result:
          "Hausse de l'investissement réelle mais inférieure aux promesses, rachats d'actions record, et creusement du déficit fédéral.",
      },
    ],
  },
  {
    key: 'service_public_renfort',
    theme: 'Services publics',
    title: 'Embaucher massivement dans les services publics',
    statement: 'Il faut embaucher massivement des fonctionnaires (hôpital, école, justice, police).',
    eco: -1,
    soc: 0,
    summary:
      "Hôpitaux saturés, déserts médicaux, manque d'enseignants, justice lente : la dégradation ressentie des services publics est une préoccupation majeure. La gauche propose des embauches massives ; la droite et le centre préfèrent réorganiser, numériser et cibler les fonctions « régaliennes ».",
    how:
      "La France compte environ 5,7 millions d'agents publics (État, hôpitaux, collectivités). Embaucher implique des dépenses durables (salaires puis pensions) ; la difficulté actuelle est aussi de recruter (concours d'enseignants qui ne font pas le plein, infirmiers qui quittent l'hôpital).",
    pros: [
      "Répond à des besoins réels : vieillissement (santé, dépendance), délais de justice, classes surchargées.",
      "Les services publics réduisent les inégalités (« patrimoine de ceux qui n'en ont pas »).",
      "Les pays nordiques combinent forte présence publique et bonnes performances économiques.",
    ],
    cons: [
      "Coût durable dans un contexte de déficit élevé.",
      "La France a déjà plus d'agents publics par habitant que la moyenne de l'OCDE : le problème serait d'organisation plus que d'effectifs.",
      "Difficultés de recrutement : créer des postes ne suffit pas à les pourvoir.",
    ],
    figures: [
      { label: 'Agents publics', value: '≈ 5,7 millions' },
      { label: "Dont fonction publique d'État", value: '≈ 2,5 millions' },
    ],
    precedents: [
      {
        title: 'Dédoublement des classes de CP et CE1 en éducation prioritaire',
        where: 'France',
        when: '2017-2020',
        what: 'Classes de 12 élèves en REP/REP+, nécessitant des milliers de postes.',
        outcome: 'mitigé',
        result:
          "Progrès mesurables mais modestes des élèves concernés en français et mathématiques (évaluations de la DEPP), au prix d'un redéploiement de postes depuis d'autres classes.",
      },
      {
        title: 'Ségur de la santé',
        where: 'France',
        when: '2020',
        what: 'Revalorisation de 183 € net/mois pour les soignants et ≈ 19 Md€ d’investissements.',
        outcome: 'mitigé',
        result:
          "Rattrapage salarial réel, mais l'attractivité de l'hôpital reste un problème (lits fermés faute de personnel).",
      },
      {
        title: 'Emplois-jeunes',
        where: 'France',
        when: '1997-2002',
        what: "≈ 350 000 emplois aidés dans le public et l'associatif.",
        outcome: 'mitigé',
        result:
          "Insertion réussie pour une partie des bénéficiaires, mais dispositif coûteux et arrêté sans pérennisation de nombreux postes.",
      },
    ],
  },
  {
    key: '32h',
    theme: 'Travail & salaires',
    title: 'Semaine de 32 heures',
    statement: 'Il faut aller progressivement vers la semaine de travail de 32 heures.',
    eco: -1,
    soc: 0,
    summary:
      "La durée légale est de 35 heures depuis les lois Aubry (2000). Une partie de la gauche propose de passer à 32 heures (souvent sur 4 jours) sans baisse de salaire. La droite veut au contraire « travailler plus », par exemple en assouplissant les 35 heures.",
    how:
      "La durée légale n'est pas un maximum : au-delà, les heures sont « supplémentaires » et mieux payées. Baisser la durée légale augmente donc le coût des heures au-delà de 32h, ou incite à embaucher. La semaine de 4 jours peut aussi se faire à durée constante (4 × 8h45).",
    pros: [
      "Partage du travail : pourrait créer des emplois.",
      "Gains de productivité, moins d'absentéisme et de burn-out observés dans plusieurs expérimentations.",
      "Meilleur équilibre vie professionnelle / vie privée, égalité femmes-hommes.",
    ],
    cons: [
      "Hausse du coût du travail si les salaires sont maintenus, risque pour la compétitivité.",
      "La France travaille déjà moins sur la vie entière que ses voisins (entrée tardive, sortie précoce).",
      "Difficile à appliquer dans les services publics et métiers en tension (hôpital).",
      "Les 35 heures ont désorganisé certains secteurs, notamment l'hôpital.",
    ],
    figures: [
      { label: 'Durée réelle moyenne (temps plein)', value: '≈ 39 h par semaine' },
      { label: 'Durée légale', value: '35 h' },
    ],
    precedents: [
      {
        title: 'Les 35 heures (lois Aubry)',
        where: 'France',
        when: '1998-2002',
        what: 'Passage de 39 h à 35 h, accompagné de baisses de cotisations.',
        outcome: 'mitigé',
        result:
          "Environ 350 000 emplois créés selon la DARES (débattu), mais coût public important, gel des salaires et forte désorganisation à l'hôpital. Plusieurs fois assouplies depuis.",
      },
      {
        title: 'Expérimentations de semaine courte',
        where: 'Islande',
        when: '2015-2019',
        what: 'Passage de 40 h à 35-36 h sans perte de salaire pour ≈ 2 500 agents publics.',
        outcome: 'succès',
        result:
          "Productivité maintenue ou améliorée, bien-être en hausse. Une large majorité des salariés islandais a ensuite obtenu une réduction ou le droit de la négocier.",
      },
      {
        title: 'Pilote de la semaine de 4 jours',
        where: 'Royaume-Uni',
        when: '2022',
        what: '61 entreprises volontaires passent à 4 jours (≈ 32 h) sans baisse de salaire pendant 6 mois.',
        outcome: 'succès',
        result:
          "92 % ont poursuivi l'expérience. Limite : entreprises volontaires, souvent dans les services ; résultats difficiles à généraliser.",
      },
    ],
  },
  {
    key: 'protectionnisme',
    theme: 'Industrie & commerce',
    title: 'Protectionnisme : taxer davantage les importations',
    statement:
      'La France et l’Europe doivent taxer davantage les importations pour protéger leur industrie et leur agriculture.',
    eco: -1,
    soc: 0.3,
    summary:
      "Face à la Chine (voitures électriques, panneaux solaires) et aux droits de douane de l'administration Trump, la question du protectionnisme revient au centre. Le RN, LFI et une partie de la droite veulent un protectionnisme plus assumé ; les libéraux défendent le libre-échange (ex. : débat sur l'accord UE-Mercosur).",
    how:
      "Les droits de douane sont fixés au niveau de l'Union européenne, pas de la France seule. On peut aussi protéger par des normes (« clauses miroirs »), des quotas, ou réserver les achats publics aux produits européens.",
    pros: [
      "Protège des emplois industriels et agricoles face à une concurrence jugée déloyale (subventions, normes sociales et environnementales plus faibles).",
      "Souveraineté : ne pas dépendre de la Chine pour les produits stratégiques (médicaments, batteries).",
      "Les États-Unis et la Chine protègent massivement leurs industries.",
    ],
    cons: [
      "Hausse des prix pour les consommateurs et les entreprises qui importent leurs composants.",
      "Risque de représailles contre nos exportations (vins, luxe, aéronautique).",
      "Peu d'emplois sauvés au regard du coût, selon de nombreuses études.",
      "Impossible à faire seul : nécessite l'accord des partenaires européens.",
    ],
    figures: [
      { label: 'Déficit commercial de la France (biens, 2024)', value: '≈ 80 Md€' },
      { label: "Part de l'industrie dans le PIB", value: '≈ 10 % (≈ 20 % en Allemagne)' },
    ],
    precedents: [
      {
        title: 'Droits de douane sur l’acier et les lave-linge',
        where: 'États-Unis',
        when: '2018',
        what: 'Taxes de 25 % sur l’acier, 10 % sur l’aluminium, jusqu’à 50 % sur les lave-linge.',
        outcome: 'échec',
        result:
          "Selon la Fed et plusieurs universités : coût quasi intégralement payé par les consommateurs et entreprises américaines ; gain d'emplois dans l'acier, mais pertes plus importantes dans les secteurs utilisateurs.",
      },
      {
        title: 'Loi Smoot-Hawley',
        where: 'États-Unis',
        when: '1930',
        what: 'Hausse généralisée des droits de douane au début de la Grande Dépression.',
        outcome: 'échec',
        result:
          "Représailles en chaîne et effondrement du commerce mondial (-60 % entre 1929 et 1934), contribuant à aggraver la crise selon la majorité des historiens.",
      },
      {
        title: 'Taxes européennes sur les voitures électriques chinoises',
        where: 'Union européenne',
        when: '2024',
        what: 'Droits additionnels jusqu’à 35 % sur les VE fabriqués en Chine.',
        outcome: 'en cours',
        result:
          "Les constructeurs chinois ont réagi en annonçant des usines en Europe (Hongrie, Espagne) et en poussant les hybrides, non concernés.",
      },
    ],
  },

  // ───────────────────────── ÉNERGIE & ENVIRONNEMENT ─────────────────────────
  {
    key: 'nucleaire',
    theme: 'Énergie',
    title: 'Relance du nucléaire',
    statement: 'Il faut relancer massivement le nucléaire en construisant de nouveaux réacteurs.',
    eco: 0,
    soc: 0,
    summary:
      "Le nucléaire produit environ 65-70 % de l'électricité française. En 2022, l'État a lancé un programme de 6 nouveaux réacteurs EPR2 (plus 8 en option). La plupart des candidats soutiennent la relance ; LFI et les écologistes défendent une sortie au profit des renouvelables.",
    how:
      "Un réacteur met 10 à 15 ans à être construit. Le débat porte sur le coût, les délais, la gestion des déchets, et sur la part respective du nucléaire et des renouvelables (solaire, éolien) dans le mix électrique de 2050.",
    pros: [
      "Électricité décarbonée et pilotable (disponible même sans vent ni soleil).",
      "Souveraineté énergétique et prix relativement stables.",
      "La France exporte de l'électricité (record en 2024).",
      "Savoir-faire industriel et emplois qualifiés.",
    ],
    cons: [
      "Coûts et délais très supérieurs aux prévisions (EPR de Flamanville).",
      "Gestion des déchets à très long terme (projet Cigéo).",
      "Risque d'accident, même faible (Fukushima 2011).",
      "Les renouvelables sont devenus moins chers et plus rapides à installer.",
    ],
    figures: [
      { label: "Part du nucléaire dans l'électricité", value: '≈ 65-70 %' },
      { label: 'Réacteurs en service', value: '57' },
      { label: 'Coût EPR Flamanville', value: '≈ 13 Md€ (3,3 Md€ prévus en 2007)' },
    ],
    precedents: [
      {
        title: 'Plan Messmer',
        where: 'France',
        when: '1974-1990',
        what: 'Après le choc pétrolier, construction de plus de 50 réacteurs en une quinzaine d’années.',
        outcome: 'succès',
        result:
          "Indépendance électrique, électricité parmi les moins carbonées et les moins chères d'Europe pendant des décennies.",
      },
      {
        title: 'EPR de Flamanville',
        where: 'France',
        when: '2007-2024',
        what: 'Nouveau réacteur de 3ᵉ génération.',
        outcome: 'échec',
        result:
          "12 ans de retard (mise en service en 2024) et un coût multiplié par 4 selon la Cour des comptes. Leçons tirées pour la conception des EPR2.",
      },
      {
        title: 'Sortie du nucléaire (Energiewende)',
        where: 'Allemagne',
        when: '2011-2023',
        what: 'Fermeture de tous les réacteurs après Fukushima, développement massif des renouvelables.',
        outcome: 'mitigé',
        result:
          "Renouvelables > 50 % de l'électricité, mais recours prolongé au charbon et au gaz, et prix de l'électricité parmi les plus élevés d'Europe.",
      },
    ],
  },
  {
    key: 'voiture_thermique_2035',
    theme: 'Environnement',
    title: 'Fin des voitures thermiques neuves en 2035',
    statement: 'Il faut maintenir l’interdiction de vente des voitures thermiques neuves en 2035.',
    eco: -0.5,
    soc: -0.5,
    summary:
      "L'Union européenne a décidé en 2023 que les voitures neuves vendues à partir de 2035 ne devraient plus émettre de CO₂. Face aux difficultés des constructeurs, un assouplissement a été proposé fin 2025. Le RN, Reconquête et LR veulent revenir sur cette mesure ; la gauche et le centre la défendent, avec plus ou moins de souplesse.",
    how:
      "La règle porte sur les ventes de véhicules neufs : les voitures thermiques existantes pourront toujours rouler et se revendre d'occasion. Le transport représente environ 30 % des émissions de gaz à effet de serre de la France.",
    pros: [
      "Indispensable pour atteindre la neutralité carbone en 2050.",
      "Donne de la visibilité aux industriels pour investir.",
      "Réduit la dépendance au pétrole importé et la pollution en ville.",
      "Le marché mondial bascule vers l'électrique : ne pas le faire, c'est laisser le terrain à la Chine.",
    ],
    cons: [
      "Prix d'achat encore élevé des voitures électriques pour les ménages modestes et ruraux.",
      "Menace pour les emplois de la filière (moteurs, sous-traitants).",
      "Dépendance aux batteries chinoises.",
      "Réseau de recharge insuffisant dans certaines zones.",
    ],
    figures: [
      { label: 'Part du transport dans les émissions', value: '≈ 30 %' },
      { label: 'Part de l’électrique dans les ventes en France (2025)', value: '≈ 18-20 %' },
    ],
    precedents: [
      {
        title: 'Bascule vers l’électrique',
        where: 'Norvège',
        when: '2017-2025',
        what: 'Exonérations fiscales massives sur les VE et objectif de 100 % de ventes électriques en 2025.',
        outcome: 'succès',
        result:
          "Plus de 90 % des voitures neuves vendues sont électriques. Coût fiscal important, financé par la rente pétrolière.",
      },
      {
        title: 'Leasing social',
        where: 'France',
        when: '2024 et 2025',
        what: 'Location de voitures électriques à partir de ≈ 100 €/mois pour les ménages modestes.',
        outcome: 'mitigé',
        result: 'Demande très supérieure à l’offre (50 000 véhicules en 2024, épuisés en quelques semaines).',
      },
    ],
  },

  // ───────────────────────── IMMIGRATION, SÉCURITÉ, JUSTICE ─────────────────────────
  {
    key: 'immigration_reduction',
    theme: 'Immigration',
    title: "Réduire fortement l'immigration",
    statement: "Il faut réduire fortement l'immigration en France.",
    eco: 0,
    soc: 1,
    summary:
      "Environ 330 000 premiers titres de séjour sont délivrés chaque année (études, famille, travail, asile). La droite et l'extrême droite veulent une réduction drastique (quotas, fin du regroupement familial, préférence nationale) ; la gauche met en avant l'intégration et les besoins de main-d'œuvre ; le centre défend « fermeté et humanité ».",
    how:
      "Une grande partie des règles dépend du droit européen (asile, libre circulation) et de la Convention européenne des droits de l'homme (droit à la vie familiale). Certaines mesures supposent donc une révision de la Constitution ou une renégociation européenne.",
    pros: [
      "Préoccupation majeure d'une grande partie des Français selon les enquêtes d'opinion.",
      "Difficultés d'intégration (logement, école, emploi) dans certains territoires.",
      "Faible taux d'exécution des obligations de quitter le territoire (OQTF), souvent cité.",
      "Le Danemark a fortement réduit les demandes d'asile avec une politique très restrictive.",
    ],
    cons: [
      "Besoins de main-d'œuvre dans plusieurs secteurs (BTP, soins, restauration, agriculture) et vieillissement de la population.",
      "La France accueille proportionnellement moins d'immigrés que l'Allemagne, l'Espagne ou la Suède.",
      "Contraintes juridiques fortes (Constitution, CEDH, droit de l'UE).",
      "Risque de stigmatisation des personnes d'origine immigrée déjà installées.",
    ],
    figures: [
      { label: 'Premiers titres de séjour (2024)', value: '≈ 336 000' },
      { label: 'Immigrés dans la population', value: '≈ 10,7 % (INSEE 2024)' },
      { label: 'Demandes d’asile (2024)', value: '≈ 155 000' },
    ],
    precedents: [
      {
        title: 'Politique migratoire restrictive',
        where: 'Danemark',
        when: '2015-2025',
        what: 'Durcissement continu (aides réduites, regroupement familial restreint, objectif « zéro demandeur d’asile »), poursuivi par la gauche sociale-démocrate.',
        outcome: 'mitigé',
        result:
          "Les demandes d'asile ont fortement baissé (au plus bas depuis des décennies) et l'extrême droite a reculé électoralement ; mais critiques du HCR et des ONG, et effets sur l'intégration débattus.",
      },
      {
        title: 'Brexit et « reprise du contrôle » des frontières',
        where: 'Royaume-Uni',
        when: '2016-2024',
        what: 'Fin de la libre circulation européenne, système à points.',
        outcome: 'échec',
        result:
          "Au regard de l'objectif, l'immigration nette a au contraire atteint un record (≈ 900 000 en 2023), l'immigration non européenne remplaçant l'européenne.",
      },
      {
        title: 'Loi immigration',
        where: 'France',
        when: '2024',
        what: 'Loi durcie au Parlement (quotas, conditions sur les aides…).',
        outcome: 'mitigé',
        result:
          "Plus d'un tiers des articles censurés par le Conseil constitutionnel (dont les plus restrictifs), illustrant les limites juridiques des mesures sans révision constitutionnelle.",
      },
    ],
  },
  {
    key: 'referendum_immigration',
    theme: 'Immigration',
    title: "Référendum sur l'immigration",
    statement: "Il faut organiser un référendum sur l'immigration.",
    eco: 0,
    soc: 1,
    summary:
      "Le RN, Reconquête et LR proposent de soumettre la politique migratoire au vote des Français. Problème : l'article 11 de la Constitution ne permet pas, selon la plupart des juristes, un référendum direct sur ce sujet. Il faudrait d'abord réviser la Constitution (article 89, qui suppose l'accord du Parlement) ou passer outre en utilisant l'article 11 de façon contestée.",
    how:
      "Le référendum peut porter sur « l'organisation des pouvoirs publics » ou des réformes « économique, sociale ou environnementale » (art. 11). L'immigration n'y figure pas explicitement. Le général de Gaulle avait utilisé l'article 11 pour réviser la Constitution en 1962, ce qui reste juridiquement débattu.",
    pros: [
      "Redonne la parole au peuple sur un sujet où beaucoup se sentent ignorés.",
      "Légitimité démocratique forte pour des mesures contestées.",
      "Pratique courante en Suisse.",
    ],
    cons: [
      "Obstacles constitutionnels importants.",
      "Un référendum peut se transformer en plébiscite pour ou contre le président.",
      "Risque de conflit avec le droit européen et la CEDH si le résultat est appliqué.",
    ],
    figures: [{ label: 'Dernier référendum national en France', value: '2005 (traité constitutionnel européen, « non » à 55 %)' }],
    precedents: [
      {
        title: 'Initiative « contre l’immigration de masse »',
        where: 'Suisse',
        when: '2014',
        what: 'Votation pour instaurer des quotas pour les Européens.',
        outcome: 'mitigé',
        result:
          "Acceptée à 50,3 %, mais appliquée de façon très édulcorée pour ne pas rompre les accords avec l'UE.",
      },
      {
        title: 'Référendum sur le Brexit',
        where: 'Royaume-Uni',
        when: '2016',
        what: 'Vote sur l’appartenance à l’UE, largement centré sur l’immigration.',
        outcome: 'débattu',
        result: 'Résultat appliqué après 4 ans de crise politique ; voir la fiche « immigration » sur ses effets.',
      },
    ],
  },
  {
    key: 'peines_plancher',
    theme: 'Justice & sécurité',
    title: 'Peines plancher',
    statement: 'Il faut instaurer des peines minimales obligatoires (peines plancher) pour certains délits et récidives.',
    eco: 0,
    soc: 1,
    summary:
      "Les peines plancher obligent le juge à prononcer une peine minimale (sauf motivation spéciale). Instaurées en 2007, supprimées en 2014, elles sont de nouveau proposées par la droite, l'extrême droite et une partie du centre, notamment pour les violences contre les forces de l'ordre et la récidive.",
    how:
      "En France, le principe d'individualisation des peines est de valeur constitutionnelle : le juge doit pouvoir adapter la peine. Les peines plancher sont donc forcément assorties d'exceptions.",
    pros: [
      "Dissuasion et message de fermeté face à la récidive.",
      "Réduit les écarts de peines d'un tribunal à l'autre.",
      "Réponse à un sentiment d'impunité exprimé par une partie de l'opinion.",
    ],
    cons: [
      "Pas d'effet démontré sur la récidive lors de la première expérience française.",
      "Aggrave la surpopulation carcérale (≈ 84 000 détenus pour ≈ 62 000 places en 2025).",
      "Limite la liberté du juge et l'individualisation des peines.",
    ],
    figures: [
      { label: 'Détenus (2025)', value: '≈ 84 000 pour ≈ 62 000 places' },
      { label: 'Densité carcérale', value: '≈ 135 % (record)' },
    ],
    precedents: [
      {
        title: 'Loi Dati sur la récidive',
        where: 'France',
        when: '2007-2014',
        what: 'Peines plancher pour les récidivistes.',
        outcome: 'échec',
        result:
          "Les juges y ont dérogé dans environ 60 % des cas éligibles ; hausse de la durée moyenne des peines et de la population carcérale, sans baisse mesurable de la récidive. Supprimées en 2014.",
      },
      {
        title: '« Three strikes and you’re out »',
        where: 'Californie (États-Unis)',
        when: '1994-2012',
        what: 'Perpétuité quasi automatique à la troisième condamnation.',
        outcome: 'échec',
        result:
          "Explosion de la population carcérale, effet sur la criminalité faible selon la plupart des études ; loi fortement assouplie par référendum en 2012.",
      },
    ],
  },
  {
    key: 'legalisation_cannabis',
    theme: 'Société',
    title: 'Légalisation du cannabis',
    statement: "Il faut légaliser le cannabis récréatif, avec une vente encadrée par l'État.",
    eco: 0,
    soc: -1,
    summary:
      "La France a l'une des législations les plus répressives d'Europe, mais aussi l'un des plus forts taux de consommation. Une partie de la gauche (LFI, écologistes) et quelques libéraux sont pour la légalisation ; le RN, LR et la majorité du centre sont contre.",
    how:
      "Plusieurs modèles existent : dépénalisation (pas de sanction pénale mais produit interdit), légalisation avec monopole d'État, ou marché privé encadré. Depuis 2020, la consommation est sanctionnée en France par une amende forfaitaire de 200 €.",
    pros: [
      "Assécher le trafic et les violences liées (règlements de comptes, points de deal).",
      "Contrôler la qualité et la teneur en THC, prévention ciblée.",
      "Recettes fiscales et économies de police et de justice.",
      "Échec de la répression : la consommation française reste parmi les plus élevées d'Europe.",
    ],
    cons: [
      "Risques pour la santé, notamment cérébrale chez les jeunes.",
      "Le marché noir ne disparaît pas complètement (produits plus forts, moins chers).",
      "Message de banalisation.",
      "Les trafiquants peuvent se reporter vers d'autres drogues (cocaïne).",
    ],
    figures: [
      { label: 'Usagers dans l’année', value: '≈ 5 millions de Français' },
      { label: 'Amende forfaitaire', value: '200 € (depuis 2020)' },
    ],
    precedents: [
      {
        title: 'Légalisation fédérale',
        where: 'Canada',
        when: '2018',
        what: 'Vente encadrée par les provinces, âge minimum, publicité interdite.',
        outcome: 'mitigé',
        result:
          "Consommation des jeunes globalement stable, majorité des achats désormais légaux, mais marché noir persistant et hausse des hospitalisations liées aux produits comestibles.",
      },
      {
        title: 'Dépénalisation de toutes les drogues',
        where: 'Portugal',
        when: '2001',
        what: 'Usage traité comme un problème de santé, pas comme un délit.',
        outcome: 'succès',
        result:
          "Forte baisse des overdoses et des contaminations VIH dans les années suivantes. Signes de dégradation récents, attribués en partie à la baisse des moyens.",
      },
      {
        title: 'Légalisation partielle',
        where: 'Allemagne',
        when: '2024',
        what: 'Possession et culture personnelle autorisées, clubs associatifs.',
        outcome: 'en cours',
        result: "Trop récent pour un bilan ; le nouveau gouvernement de 2025 envisage de revenir partiellement dessus.",
      },
    ],
  },
  {
    key: 'fin_de_vie',
    theme: 'Société',
    title: 'Aide active à mourir',
    statement: "Il faut maintenir la loi qui autorise l'aide active à mourir, sous conditions strictes.",
    eco: 0,
    soc: -1,
    summary:
      "Jusqu'ici, la loi Claeys-Leonetti (2016) n'autorisait que la « sédation profonde et continue » en toute fin de vie, ni l'euthanasie ni le suicide assisté. La loi créant un « droit à l'aide à mourir » a été définitivement adoptée le 15 juillet 2026 (291 voix contre 241), validée avec réserves par le Conseil constitutionnel et promulguée en août 2026, pour une entrée en application annoncée en janvier 2027. La question devient : l'appliquer telle quelle, l'élargir ou la remettre en cause. Le sujet traverse les partis.",
    how:
      "Deux modèles : le suicide assisté (le patient s'administre lui-même le produit) et l'euthanasie (un soignant l'administre). Les conditions habituelles : majeur, maladie grave et incurable, souffrances réfractaires, demande libre et répétée, avis médical collégial.",
    pros: [
      "Liberté de choisir sa fin de vie, respect de la dignité.",
      "Mettre fin à des situations de souffrance insupportables.",
      "Éviter les départs vers la Belgique ou la Suisse.",
      "Soutien d'une large majorité de Français dans les sondages.",
    ],
    cons: [
      "Risque de pression sur les personnes vulnérables, âgées ou handicapées.",
      "Les soins palliatifs restent insuffisants : une partie des départements n'a pas d'unité dédiée.",
      "Élargissement progressif des critères observé dans certains pays (Belgique, Canada).",
      "Opposition d'une partie des soignants (clause de conscience).",
    ],
    figures: [
      { label: 'Loi « aide à mourir »', value: 'Adoptée définitivement le 15 juillet 2026 (291 voix contre 241), promulguée le 18 août 2026' },
      { label: '1ʳᵉ lecture à l’Assemblée', value: '305 voix contre 199 (mai 2025)' },
    ],
    precedents: [
      {
        title: 'Loi sur l’euthanasie',
        where: 'Belgique / Pays-Bas',
        when: '2002',
        what: 'Légalisation de l’euthanasie sous conditions.',
        outcome: 'débattu',
        result:
          "Pratique stabilisée et soutenue par la population, mais élargissements (mineurs, souffrance psychique) qui alimentent le débat sur la « pente glissante ».",
      },
      {
        title: 'Death with Dignity Act',
        where: 'Oregon (États-Unis)',
        when: '1997',
        what: 'Suicide assisté pour les patients ayant moins de 6 mois à vivre.',
        outcome: 'débattu',
        result:
          "Cadre strict resté stable ; environ un tiers des patients qui obtiennent le produit ne l'utilisent finalement pas.",
      },
      {
        title: 'Aide médicale à mourir (AMM)',
        where: 'Canada',
        when: '2016',
        what: 'Euthanasie et suicide assisté, critères élargis en 2021.',
        outcome: 'débattu',
        result:
          "Près de 5 % des décès en 2023, l'un des taux les plus élevés au monde ; controverses sur certains cas impliquant pauvreté ou handicap.",
      },
    ],
  },
  {
    key: 'uniforme_ecole',
    theme: 'Éducation',
    title: "Uniforme à l'école",
    statement: "Il faut généraliser l'uniforme (ou la tenue unique) à l'école.",
    eco: 0,
    soc: 1,
    summary:
      "Une expérimentation de « tenue unique » a été lancée à la rentrée 2024 dans une centaine d'établissements volontaires. La droite et l'extrême droite proposent de la généraliser ; la gauche y voit une mesure symbolique qui ne répond pas aux vrais problèmes de l'école.",
    how:
      "La mesure est surtout symbolique et peu coûteuse pour l'État, mais son coût pour les familles ou les collectivités (≈ 200 € par élève) doit être pris en charge.",
    pros: [
      "Réduit les inégalités visibles et la pression des marques.",
      "Renforce le sentiment d'appartenance et l'autorité de l'école.",
      "Peut limiter les contournements de la loi sur les signes religieux (abayas).",
    ],
    cons: [
      "Aucune preuve solide d'effet sur les résultats scolaires.",
      "Coût pour les collectivités ou les familles.",
      "Mesure symbolique qui détourne des vrais enjeux (niveau, recrutement des enseignants).",
    ],
    figures: [{ label: 'Coût estimé', value: '≈ 200 € par élève et par an' }],
    precedents: [
      {
        title: 'Uniforme généralisé',
        where: 'Royaume-Uni',
        when: 'Tradition',
        what: 'Uniforme obligatoire dans la quasi-totalité des établissements.',
        outcome: 'débattu',
        result:
          "Les études ne trouvent pas d'effet net sur les résultats ; effets possibles sur le climat scolaire et le sentiment d'appartenance.",
      },
      {
        title: 'Expérimentation de la tenue unique',
        where: 'France',
        when: '2024-2026',
        what: 'Une centaine d’établissements volontaires.',
        outcome: 'en cours',
        result: "Bilan attendu ; certaines collectivités ont renoncé faute d'adhésion ou de financement.",
      },
    ],
  },

  // ───────────────────────── INSTITUTIONS & DÉMOCRATIE ─────────────────────────
  {
    key: 'ric',
    theme: 'Institutions',
    title: "Référendum d'initiative citoyenne (RIC)",
    statement:
      "Il faut instaurer le référendum d'initiative citoyenne (RIC) : les citoyens pourraient déclencher un vote avec un nombre suffisant de signatures.",
    eco: 0,
    soc: 0,
    summary:
      "Popularisé par les Gilets jaunes en 2018, le RIC permettrait aux citoyens de proposer ou d'abroger une loi, voire de révoquer un élu. LFI et le RN le soutiennent (avec des modalités différentes) ; le centre et LR y sont plutôt opposés.",
    how:
      "Il existe déjà un « référendum d'initiative partagée » (RIP) depuis 2008 : il faut 1/5ᵉ des parlementaires et 1/10ᵉ des électeurs (≈ 4,8 millions de signatures). Il n'a jamais abouti. Le RIC abaisserait fortement ces seuils et se passerait des parlementaires.",
    pros: [
      "Renforce la participation et la confiance dans la démocratie.",
      "Permet de trancher des sujets que les élus évitent.",
      "Fonctionne depuis plus d'un siècle en Suisse.",
    ],
    cons: [
      "Risque de décisions sur des sujets complexes tranchées par oui/non.",
      "Vulnérable aux campagnes d'influence et à la désinformation.",
      "Peut produire des décisions contradictoires ou budgétairement intenables.",
      "Participation parfois faible, au profit de minorités mobilisées.",
    ],
    figures: [{ label: 'Seuil actuel du RIP', value: '≈ 4,8 millions de signatures + 185 parlementaires' }],
    precedents: [
      {
        title: 'Initiative populaire fédérale',
        where: 'Suisse',
        when: 'Depuis 1891',
        what: '100 000 signatures pour soumettre une modification de la Constitution au vote.',
        outcome: 'succès',
        result:
          "Pilier de la démocratie suisse ; la plupart des initiatives sont rejetées, mais elles influencent fortement le débat et la législation.",
      },
      {
        title: 'Propositions de vote (dont Proposition 13)',
        where: 'Californie (États-Unis)',
        when: '1978',
        what: 'Plafonnement de la taxe foncière par initiative citoyenne.',
        outcome: 'débattu',
        result:
          "Très populaire, mais a durablement réduit le financement des écoles et des collectivités. Exemple souvent cité des effets à long terme imprévus.",
      },
      {
        title: 'RIP sur la privatisation d’Aéroports de Paris',
        where: 'France',
        when: '2019-2020',
        what: 'Premier RIP lancé contre la privatisation d’ADP.',
        outcome: 'échec',
        result: '≈ 1,1 million de signatures recueillies, loin des ≈ 4,7 millions requis : le seuil est jugé quasi inatteignable.',
      },
    ],
  },
  {
    key: 'proportionnelle',
    theme: 'Institutions',
    title: 'Proportionnelle aux législatives',
    statement: 'Les députés doivent être élus à la proportionnelle.',
    eco: 0,
    soc: 0,
    summary:
      "Les députés sont élus au scrutin majoritaire à deux tours par circonscription, ce qui favorise les grands partis et les majorités claires. La proportionnelle donne à chaque parti un nombre de sièges proportionnel à ses voix. Elle est soutenue par le RN, LFI, le MoDem et une partie de la gauche ; LR y est plutôt opposé.",
    how:
      "Plusieurs variantes : proportionnelle intégrale, par département, ou mixte (une partie des députés élus à la proportionnelle, comme en Allemagne). Une simple loi suffit pour la mettre en place (pas besoin de réviser la Constitution).",
    pros: [
      "Représentation plus fidèle de la diversité des opinions.",
      "Pousse aux compromis et aux coalitions, comme dans la plupart des pays européens.",
      "Réduit le sentiment que des millions d'électeurs ne sont pas représentés.",
    ],
    cons: [
      "Rend plus difficile la constitution de majorités stables.",
      "Affaiblit le lien entre un député et son territoire.",
      "Renforce le pouvoir des appareils de partis (qui font les listes).",
    ],
    figures: [{ label: 'Pays de l’UE utilisant une forme de proportionnelle', value: 'La très grande majorité' }],
    precedents: [
      {
        title: 'Législatives de 1986',
        where: 'France',
        when: '1986',
        what: 'Seules législatives de la Vᵉ République à la proportionnelle départementale.',
        outcome: 'débattu',
        result:
          "Entrée de 35 députés FN à l'Assemblée, cohabitation Mitterrand-Chirac ; retour au scrutin majoritaire dès 1988.",
      },
      {
        title: 'Système mixte',
        where: 'Allemagne',
        when: 'Depuis 1949',
        what: 'Moitié des sièges par circonscription, ajustement proportionnel.',
        outcome: 'succès',
        result: 'Gouvernements de coalition généralement stables, même si les négociations peuvent durer des mois.',
      },
    ],
  },

  // ───────────────────────── EUROPE & INTERNATIONAL ─────────────────────────
  {
    key: 'europe_federale',
    theme: 'Europe',
    title: "Plus d'intégration européenne",
    statement:
      "Il faut davantage d'intégration européenne : défense commune, emprunt commun, budget européen renforcé.",
    eco: 0,
    soc: -0.5,
    summary:
      "Le centre, la gauche sociale-démocrate et les écologistes défendent une Europe plus intégrée (défense, emprunts communs, industrie). Le RN et Reconquête défendent une « Europe des nations » et le retour de compétences aux États ; LFI veut rompre avec les traités actuels jugés trop libéraux.",
    how:
      "Toute nouvelle compétence de l'UE nécessite en principe l'accord unanime des 27 États. En 2020, l'UE a pour la première fois emprunté en commun (plan de relance de 750 Md€).",
    pros: [
      "Peser face aux États-Unis, à la Chine et à la Russie.",
      "Mutualiser les coûts (défense, recherche, énergie).",
      "Le plan de relance commun a amorti le choc du Covid.",
    ],
    cons: [
      "Perte de souveraineté nationale et de contrôle démocratique.",
      "Les intérêts des 27 pays divergent (énergie, commerce, défense).",
      "Le « non » français de 2005 a montré la méfiance d'une partie des citoyens.",
    ],
    figures: [{ label: 'Plan de relance européen (NextGenerationEU)', value: '≈ 750 Md€ d’emprunt commun (2020)' }],
    precedents: [
      {
        title: 'Plan de relance NextGenerationEU',
        where: 'Union européenne',
        when: '2020',
        what: 'Premier grand emprunt commun européen.',
        outcome: 'succès',
        result:
          "A rassuré les marchés et financé la relance ; la question de son remboursement et de sa reconduction reste ouverte.",
      },
      {
        title: 'Communauté européenne de défense (CED)',
        where: 'France / Europe',
        when: '1954',
        what: 'Projet d’armée européenne commune.',
        outcome: 'échec',
        result: "Rejeté par l'Assemblée nationale française ; la défense européenne est restée largement nationale et otanienne depuis.",
      },
      {
        title: "L'euro",
        where: 'Zone euro',
        when: '1999-2002',
        what: 'Monnaie unique pour (aujourd’hui) 20 pays.',
        outcome: 'mitigé',
        result:
          "Stabilité des prix et taux bas, mais crise de la zone euro en 2010-2012 et divergences entre pays du Nord et du Sud.",
      },
    ],
  },
  {
    key: 'sortie_ue_traites',
    theme: 'Europe',
    title: 'S’affranchir des règles européennes',
    statement:
      "La France doit pouvoir s'affranchir des règles européennes quand elles la contraignent (primauté du droit national, désobéissance aux traités).",
    eco: 0,
    soc: 0.5,
    summary:
      "Sans parler de « Frexit », le RN propose la primauté du droit français sur le droit européen dans certains domaines, et LFI la « désobéissance » aux règles budgétaires ou de concurrence. Le centre, LR et les socialistes défendent le respect des traités, quitte à les faire évoluer.",
    how:
      "Les traités européens ont une valeur supérieure aux lois françaises (mais pas à la Constitution, selon le Conseil d'État). Ne pas les appliquer expose à des procédures de la Cour de justice de l'UE, des amendes et des gels de fonds.",
    pros: [
      "Retrouver des marges de manœuvre (budget, immigration, énergie, achats publics).",
      "Respect de la volonté des électeurs nationaux.",
      "D'autres États (Hongrie, Pologne) ont tenu tête à Bruxelles.",
    ],
    cons: [
      "Risque de sanctions financières et de perte de fonds européens.",
      "Affaiblit le marché unique dont dépendent nos exportations.",
      "Peut provoquer une crise de confiance sur la dette française.",
      "Si chaque pays fait de même, l'UE ne fonctionne plus.",
    ],
    figures: [{ label: 'Part de l’UE dans les exportations françaises', value: '≈ 55 %' }],
    precedents: [
      {
        title: 'Brexit',
        where: 'Royaume-Uni',
        when: '2016-2020',
        what: 'Sortie complète de l’Union européenne.',
        outcome: 'échec',
        result:
          "Selon l'Office for Budget Responsibility (organisme public britannique), le PIB serait à terme ≈ 4 % plus bas qu'en restant dans l'UE ; baisse des échanges avec l'UE.",
      },
      {
        title: 'Référendum grec contre le plan d’austérité',
        where: 'Grèce',
        when: '2015',
        what: '61 % de « non » au plan des créanciers européens.',
        outcome: 'échec',
        result: 'Le gouvernement Tsipras a finalement accepté un plan plus dur une semaine plus tard, sous la menace d’une sortie de l’euro.',
      },
      {
        title: 'Conflit sur l’État de droit',
        where: 'Hongrie / Pologne',
        when: '2018-2024',
        what: 'Contestation de la primauté du droit européen.',
        outcome: 'mitigé',
        result: 'Des dizaines de milliards d’euros de fonds européens gelés ; la Pologne a changé de cap après l’alternance de 2023.',
      },
    ],
  },
  {
    key: 'aide_ukraine',
    theme: 'International',
    title: "Soutien militaire à l'Ukraine",
    statement: "Il faut maintenir ou renforcer l'aide militaire de la France à l'Ukraine.",
    eco: 0,
    soc: 0,
    summary:
      "Depuis l'invasion russe de février 2022, la France fournit armes et formation à l'Ukraine. Le centre, LR, les socialistes et les écologistes soutiennent cette aide ; le RN la soutient avec des réserves (pas d'armes de longue portée, pas de troupes) ; LFI s'oppose à l'escalade et prône la négociation ; Reconquête est critique.",
    how:
      "L'aide comprend des livraisons d'armes (canons Caesar, missiles), une participation aux mécanismes européens de financement, et la formation de soldats. Le débat porte aussi sur l'envoi éventuel de troupes européennes pour garantir un cessez-le-feu.",
    pros: [
      "Empêcher la Russie de gagner une guerre d'agression, qui menacerait ensuite d'autres pays européens.",
      "Respect du droit international et des frontières.",
      "Crédibilité de la France et de l'Europe face au désengagement américain.",
    ],
    cons: [
      "Coût budgétaire et prélèvement sur les stocks de nos propres armées.",
      "Risque d'escalade avec une puissance nucléaire.",
      "Certains estiment qu'une négociation rapide limiterait les pertes humaines.",
    ],
    figures: [{ label: 'Aide militaire française cumulée', value: 'plusieurs milliards d’euros depuis 2022 (≈ 3 à 4 Md€ selon les décomptes)' }],
    precedents: [
      {
        title: 'Prêt-bail (Lend-Lease)',
        where: 'États-Unis → Royaume-Uni, URSS',
        when: '1941-1945',
        what: 'Fourniture massive d’armements à des pays en guerre sans intervention directe initiale.',
        outcome: 'succès',
        result: 'A joué un rôle important dans la capacité des Alliés à tenir puis à vaincre.',
      },
      {
        title: 'Accords de Minsk',
        where: 'Ukraine / Russie',
        when: '2014-2015',
        what: 'Cessez-le-feu négocié avec la médiation de la France et de l’Allemagne après l’annexion de la Crimée.',
        outcome: 'échec',
        result: 'Jamais pleinement appliqués ; la guerre a repris à grande échelle en 2022. Souvent cité dans le débat sur les garanties de sécurité d’un futur accord.',
      },
    ],
  },
];

export const ISSUE_BY_KEY: Record<string, Issue> = Object.fromEntries(ISSUES.map((i) => [i.key, i]));

export const THEMES = Array.from(new Set(ISSUES.map((i) => i.theme)));
