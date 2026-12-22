# 🧭 Boussole 2027

Application web gratuite pour comprendre la présidentielle française de 2027 :

| Onglet | Ce qu'on y trouve |
|---|---|
| **Application installable (PWA)** | Bouton « Installer l'application » (Chrome, Edge, Android) ou « Sur l'écran d'accueil » (iOS). Fonctionne entièrement hors ligne : le service worker `public/sw.js` met en cache tous les fichiers du site. Quand une nouvelle version est publiée, un bandeau propose de recharger. Sur téléphone, la navigation se fait par une barre d'onglets en bas d'écran (toucher l'onglet actif remonte en haut de page ou revient à l'accueil de la rubrique) ; l'en-tête, compact, s'efface pendant la lecture et réapparaît dès qu'on remonte, avec un bouton retour sur les fiches. Le bouton retour du navigateur retrouve la position de lecture de la page précédente. |
| **Boussole** | Carte 2D : axe économique (social ↔ libéral) × axe sociétal (progressiste ↔ ferme). Position « programme » et position actualisée selon les déclarations récentes (flèches). Taille des pastilles = sondages (option). Textes et pastilles restent lisibles sur téléphone. En dessous : **agenda de la campagne** (prochaines échéances, dates du scrutin, derniers faits marquants). |
| **Candidats** | Candidats **déclarés uniquement**. Vue d'ensemble sur les deux axes, puis fiche par candidat : ligne politique, mesures phares, **pourquoi ce positionnement** (mesures qui le fondent et le nuancent), programme par thème, position sur 22 sujets, déclarations, actualité, sondages. **Comparateur** : deux candidats côte à côte, sujet par sujet (`#/comparer/<id1>,<id2>`). |
| **Sondages** | Tous les sondages du 1ᵉʳ tour depuis 2025, moyenne lissée, dynamique à 1 et 3 mois, filtre par institut et période, tableau des derniers sondages, hypothèses de second tour. **Chances d'accéder au second tour** (20 000 scénarios simulés autour de la moyenne, `src/lib/forecast.ts`) et **simulateur de second tour** (choix des finalistes, report des voix des éliminés réglable, par défaut selon la proximité sur la boussole, comparé aux sondages du duel). |
| **Quiz** | Banque de 88 affirmations (4 formulations par sujet) ; chaque quiz en tire 10, 16 ou 22, différentes à chaque fois. Les quiz successifs s'additionnent dans un profil gardé sur l'appareil, effaçable avec « Oublier mon profil ». Réponses en 5 niveaux + « important pour moi ». Résultat : affinité en % avec chaque candidat, points d'accord / de désaccord, votre position sur la boussole, **« Pourquoi ils répondent ça »** (pour chaque sujet, la position et la mesure concrète de chaque candidat, du plus proche au plus éloigné de votre réponse), et **partage du résultat** (image + texte avec le lien du quiz, via le partage du téléphone ; sur ordinateur, texte copié et image téléchargée). |
| **Idées & histoire** | Trois façons de parcourir : **les dossiers**, **« Qui pense quoi »** (tableau idées × candidats, de « fortement pour » à « fortement contre », `#/idees/tableau`) et **« Par candidat »** (idées soutenues, partagées et rejetées par un candidat, avec ses mesures, `#/idees/par-candidat,<id>`). Pour chaque grande idée, un dossier : enjeu, variantes proposées par les candidats, débat, coût, gagnants / perdants, faisabilité juridique, **précédents** (objectif affiché, résultat, justification du verdict, leçon pour 2027) et synthèse. |
| **La France en chiffres** | Six écrans de chiffres officiels pour comprendre le pays : compteur de la dette publique en temps réel (extrapolé du dernier chiffre Insee), camembert des dépenses (budget de l'État 2026 et toute la dépense publique 2025), PIB et croissance, actifs / chômeurs / retraités, délits et crimes enregistrés, immigration. Chaque écran explique les chiffres et cite ses sources, et propose **« Comparer dans le temps »** : les mêmes indicateurs décennie par décennie depuis les années 60 (séries longues dans `src/data/france-history.ts`, avec les ruptures de méthode signalées). |
| **Confidentialité** | Pas de compte, pas de cookie : les réponses au quiz restent dans le navigateur (mention sur la page du quiz et dans « Méthode & sources »). Mesure d'audience anonyme facultative avec **GoatCounter** : renseigner l'identifiant du compte dans `package.json` → `goatcounter` (vide = aucune mesure). Seule l'adresse de la page vue est envoyée (aucun cookie, aucun identifiant) ; chacun peut refuser d'être compté depuis « Méthode & sources », qui indique aussi si les visites de l'appareil sont comptées. |
| **Voter** | `#/voter` : dates limites d'inscription (calculées : 6ᵉ mercredi en ligne, 6ᵉ vendredi en mairie avant le 1er tour), dates des deux tours, démarches (inscription, procuration, pièce d'identité) avec liens officiels, et **ajout des dates à son agenda** (fichier .ics avec rappel). |
| **Recherche** | Loupe dans l'en-tête (ou touche `/`, Ctrl + K) : candidats, idées, mesures des candidats, chiffres clés et rubriques, sans accents ni majuscules. |
| **Ce qui a bougé** | Journal des changements de position (`src/data/history.json`, tenu chaque jour par `scripts/record-history.mjs`) : déplacements sur la boussole avec la justification de l'IA, changements de position sur un sujet. Sur l'accueil et sur chaque fiche candidat. |
| **Partage** | Bouton « Partager » sur les fiches candidats et les dossiers : le lien (`c/<id>/`, `i/<clé>/`) a son propre aperçu (titre, texte, image), généré à la compilation. Quiz : « Me comparer à un proche » crée un lien qui ne contient que la position sur les deux axes et le podium (jamais les réponses) ; le proche voit les deux profils sur la boussole. |
| **Flux RSS et intégration** | `feed.xml` (généré à la compilation) : changements de position et derniers sondages. Toute page s'intègre sur un autre site en iframe avec `?embed` dans l'adresse (sans en-tête ni menus) ; code prêt à copier dans « Méthode & sources ». |
| **Ordre des candidats** | Sondages ou alphabétique, au choix (tableau « Qui pense quoi », vue par candidat, comparateur, liste des candidats) : gardé sur l'appareil. |
| **Mode clair / sombre** | Bouton soleil / lune dans l’en-tête. Suit le réglage de l’appareil tant que l’utilisateur n’a rien choisi, puis mémorise son choix. |

## 💸 Coût : 0 €

| Brique | Solution gratuite |
|---|---|
| Hébergement | **GitHub Pages** (site statique) — ou Netlify / Cloudflare Pages |
| Sondages | Page Wikipédia « Liste de sondages sur l'élection présidentielle française de 2027 », analysée chaque jour |
| Actualités | Flux RSS publics de Google Actualités |
| IA (actualisation des positions) | **GitHub Models** via le jeton fourni automatiquement par GitHub Actions — aucune clé, aucun compte payant. Option : clé gratuite Google Gemini |
| Planification | GitHub Actions (trois passages par jour, gratuit pour les dépôts publics) |
| Données du quiz | Stockées uniquement dans le navigateur de l'utilisateur |
| Polices | Inter et Newsreader hébergées avec le site (paquets `@fontsource-variable`) : aucun appel à Google Fonts |

## 🚀 Lancer en local

```powershell
npm install
npm run dev
```

Puis ouvrir http://localhost:5173.

Lancer les tests (calcul du quiz, moyenne des sondages, agenda, contrôle des données, journal des positions) et la vérification du code :

```powershell
npm test
```

```powershell
npm run lint
```

Tests de bout en bout dans un vrai navigateur (Playwright, téléphone et ordinateur) : aucune page ne déborde à 375 px, navigation et retour arrière, quiz complet, aucune donnée envoyée, accessibilité (axe, thèmes clair et sombre). Une fois pour installer le navigateur de test :

```powershell
npm run test:e2e:install
```

```powershell
npm run test:e2e
```

Après l'ajout d'une photo de candidat (`npm run update:photos`), régénérer les miniatures WebP :

```powershell
npm run update:thumbs
```

Actualiser les données à la main :

```powershell
npm run update:polls
```

```powershell
npm run update:news
```

## 🌍 Mettre en ligne (gratuit, ~5 minutes)

1. Créer un dépôt **public** sur GitHub (ex. `boussole-2027`) et y pousser ce dossier :
   ```powershell
   git init; git add .; git commit -m "Boussole 2027"; git branch -M main
   ```
   ```powershell
   git remote add origin https://github.com/<votre-compte>/boussole-2027.git; git push -u origin main
   ```
2. Sur GitHub : **Settings → Pages → Source : GitHub Actions**.
3. Le site est publié à chaque push, puis **actualisé trois fois par jour** (vers 4 h 23, 10 h 41 et 16 h 17 UTC : sondages et actualités ; analyse des positions par l'IA au premier passage). GitHub peut décaler ces horaires de plusieurs heures quand ses serveurs sont chargés.
   On peut aussi lancer la mise à jour à la main : **Actions → « Actualiser les données et publier » → Run workflow**.
4. Adresse du site : `https://<votre-compte>.github.io/boussole-2027/`

> **IA NVIDIA Nemotron (prioritaire)** : ajouter un secret `NVIDIA_API_KEY` (clé build.nvidia.com) — `gh secret set NVIDIA_API_KEY`.
> Si la clé est refusée (401/403) ou le quota épuisé (429), le script passe tout seul à GitHub Models, puis à Gemini. Chaque mise à jour ne peut déplacer un candidat que de ±0,5 point par axe, et le contrôle des données refuse un saut de plus d'un point ou un revirement complet sur un sujet (les données de la veille sont alors gardées).
> Le modèle se change avec la variable `NVIDIA_MODEL` (défaut : `nvidia/nemotron-3.5-super-vl-120b-a12b`, Nemotron 3.5 Super VL).
> En local : `$env:NVIDIA_API_KEY="..."; npm run update:positions`.
>
> **Dépôt privé** : la publication GitHub Pages est désactivée par défaut (variable `DEPLOY_PAGES=true` pour l'activer, compte payant requis pour un dépôt privé).
> La mise à jour quotidienne des données fonctionne quand même (GitHub Actions gratuit sur dépôt privé : 2 000 min/mois, ce script en utilise ~6 par jour).
>
> L'IA GitHub Models nécessite que la fonctionnalité soit disponible sur votre compte (gratuite avec quota journalier).
> Si elle ne l'est pas, ajoutez un secret `GEMINI_API_KEY` (clé gratuite sur aistudio.google.com) ; sans aucune des deux,
> le site fonctionne normalement, seule la position « déclarations récentes » n'est pas recalculée.

## 🗂️ Structure

```
src/
  data/
    candidates.json   ← candidats : programme, positions, déclarations (édité à la main + IA)
    issues.ts         ← 22 thèmes : question du quiz, explication, pour/contre, précédents historiques
    issue-details/    ← un JSON par idée : enjeu, variantes, coût, faisabilité, analyse des précédents
    polls.json        ← sondages (généré par scripts/update_polls.py)
    news.json         ← actualités (généré par scripts/update-news.mjs)
  pages/              ← un fichier par onglet, chargé à la demande (+ ComparePage : comparateur)
  components/         ← boussole (SVG), graphique des sondages (SVG), agenda, éléments d'interface
  lib/                ← calculs (quiz, sondages, agenda), PWA, thème, partage du résultat
  lib/__tests__/      ← tests (Vitest)
public/
  manifest.webmanifest, sw.js, icons/   ← PWA (icônes générées par scripts/make-icons.mjs)
scripts/
  update_polls.py     ← Wikipédia → polls.json
  polls_parser.py     ← analyse des tableaux Wikipédia
  update-news.mjs     ← Google Actualités RSS → news.json
  update-positions.mjs← IA → champ "drift" de chaque candidat
  validate-data.mjs   ← contrôle les données récupérées avant leur enregistrement (sinon garde celles de la veille)
  make-og-image.py    ← image d'aperçu des liens partagés (public/og-image.png)
.github/workflows/update-and-deploy.yml
```

## ✏️ Mettre à jour le contenu

- **Ajouter / modifier un candidat** : éditer `src/data/candidates.json` (positions de −10 à +10, positions sur les sujets de −2 à +2). Seuls les candidats `"status": "déclaré"` sont affichés. Chaque mesure peut porter `eco` / `soc` (−2…+2), `why` (justification) et `flagship` (mesure phare).
- **Compléter une idée** : `src/data/issue-details/<clé>.json` (le tableau `precedents` suit l'ordre de `issues.ts`).
- **Nouvelle version de l'application installée** : rien à faire. À chaque compilation, `vite.config.ts` inscrit dans `dist/sw.js` une version calculée à partir des fichiers et la liste des fichiers à mettre en cache, chacun avec l'empreinte de son contenu : les visiteurs ne retéléchargent que les fichiers qui ont changé. Le bandeau « nouvelle version » n'apparaît que si la version de `package.json` change (fichier `version.json`) : une simple actualisation des données passe sans bandeau. **Augmenter la version à chaque changement visible du code.**
- **Soirée électorale** : ajouter dans `src/data/candidates.json` → `context.results` un objet par publication (le plus récent en dernier) : `{ "round": 1, "date": "2027-04-18", "final": false, "label": "Estimations à 20 h", "turnout": 74.2, "source": "https://…", "scores": { "<id du candidat>": 24.1, … } }`. Les résultats s'affichent alors en tête de la boussole et des sondages ; `validate-data.mjs` les contrôle. L'en-tête passe tout seul de « 1ᵉʳ tour dans… » à « 1ᵉʳ tour aujourd'hui », puis au compte à rebours du second tour (`context.secondRound`).
- **Glossaire** : `src/data/glossary.ts` (affiché dans Méthode & sources, et proposé par la recherche).
- **Résultats automatiques le soir du vote** : le workflow se déclenche toutes les 10 minutes les soirs du 18 avril et du 2 mai 2027 (20 h – 2 h). Il suffit de renseigner la variable GitHub `RESULTS_URL` (fichier de résultats nationaux du ministère de l'Intérieur, CSV ou JSON) : `scripts/update-results.mjs` remplit `context.results`, puis le site est republié. `RESULTS_FINAL = true` une fois les résultats proclamés. À tester quelques jours avant avec le fichier de 2022.
- **Les sondages se trompent-ils ?** : `src/data/past-elections.json`, produit une fois pour toutes par `python scripts/past-polls.py` (sondages 2017 et 2022 de Wikipédia, résultats officiels).
- **Simulateur de budget** : `src/data/budgetMeasures.ts`. Chaque fourchette doit reprendre un chiffrage cité dans le dossier de l'idée correspondante (`issue-details/<clé>.json`, champ `cost`).
- **Lecture facile** : `src/data/easyRead.ts`, une version simplifiée de chaque résumé d'idée et de candidat. À mettre à jour quand un résumé change (un test signale les oublis).
- **Agenda par abonnement** : la compilation produit `agenda.ics` (dates de vote, rappels de procuration, échéances datées de `context.upcoming`).
- **Plan du site et flux** : la compilation produit `sitemap.xml` (à déclarer dans Google Search Console), `feed.xml` (flux général) et un flux par candidat `c/<id>/feed.xml`.
- **Aperçu des liens partagés** : balises Open Graph dans `index.html` et image `public/og-image.png` (régénérer avec `python scripts/make-og-image.py`). L'adresse du site vient du champ `homepage` de `package.json` (ou de la variable `SITE_URL` à la compilation).
- **Données quotidiennes** : avant d'enregistrer, `scripts/validate-data.mjs --restore` vérifie sondages, actualités et candidats (structure, valeurs plausibles, pas de perte massive) ; un fichier suspect est remplacé par la version de la veille et un avertissement apparaît dans GitHub Actions.
- **Mises à jour** : Dependabot (`.github/dependabot.yml`) propose chaque lundi les nouvelles versions des actions et des paquets npm, à relire avant fusion.
- **Performance** : chaque onglet est un fichier séparé, chargé à la demande puis préchargé en arrière-plan. `polls.json` est allégé à la compilation (seuls les champs affichés sont gardés : institut, date, résultats) ; le fichier source garde tout. Les dossiers d'idées ne sont chargés qu'à leur ouverture (le tableau utilise un index généré à la compilation) et les actualités candidat par candidat (10 articles chacun).
- **Ajouter une idée** : ajouter une entrée dans `src/data/issues.ts` ; elle apparaît automatiquement dans le quiz et l'onglet Idées.
- **Mettre à jour les chiffres clés** : modifier `src/data/france-stats.ts` (chaque bloc indique sa date de référence et sa source), puis `STATS_CHECKED_AT`.
- Les positions sur la boussole sont des **estimations argumentées** : la justification est affichée pour chaque candidat.

## ⚖️ Neutralité

Outil pédagogique non partisan. Positions estimées à partir des programmes et déclarations publiques ; l'actualisation
par IA est plafonnée (±2 points), lissée et toujours expliquée. Le quiz n'est pas une consigne de vote.
