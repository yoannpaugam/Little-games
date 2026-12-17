# 🎲 Little Games

Des jeux d'ambiance à partager entre amis, sur un ou plusieurs appareils.
Application web **100 % statique** (HTML + CSS + JavaScript, sans framework ni build) : elle se dépose telle quelle sur GitHub Pages.

| Jeu | Dossier | Statut |
| --- | --- | --- |
| 🎬 Affiches | `games/movie-posters/` | ✅ jouable |
| 👤 Visages (Morceaux, portraits de jeunesse) | `games/faces/` | ✅ jouable |
| 📚 Livres | `games/books/` | ✅ jouable |
| 🌍 Géoquizz | `games/geo/` | ✅ jouable |
| 👣 Le chemin | `games/path/` | ✅ jouable |
| 🧩 Nonogramme | `games/nonogram/` | ✅ jouable |
| 🐕 Chiens | `games/dogs/` | ✅ jouable |
| ♀️ Pionnières | `games/women/` | ✅ jouable |
| 📣 Dans la rue | `games/movements/` | ✅ jouable |
| 🔎 Murdoku | `games/mole/` | ✅ jouable (grilles infinies) |
| 🧊 Ice-block | `games/ice-block/` | ✅ jouable (banquise 9 × 9, modes Passage et Glissade vérifiés par un solveur) |
| 🎲 Compète de zinzin | `games/zinzin/` | ✅ jouable (1 ou plusieurs téléphones) |

---

## 🚀 Mise en ligne sur GitHub Pages

1. Crée un dépôt sur GitHub et dépose-y tout le contenu de ce dossier.
2. Va dans **Settings → Pages**, choisis **Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. Au bout d'une minute, le jeu est disponible sur `https://<ton-pseudo>.github.io/<nom-du-depot>/`.

> Les modules JavaScript ne fonctionnent pas en ouvrant `index.html` en double-cliquant (`file://`).
> En local, lance un petit serveur : `npm start` (ou `python3 -m http.server`), puis ouvre http://localhost:8080.

## 🖼️ Les affiches

Les affiches viennent de TMDB : `data/posters.json` contient le chemin de chacune, et l'image est chargée depuis TMDB au moment du jeu.

**Par défaut (sans rien configurer)**, le jeu cherche chaque affiche sur Wikipédia, directement depuis le navigateur, puis la garde en mémoire sur l'appareil. Il n'affiche une image que si le titre de l'article Wikipédia correspond au film. Les options ci-dessous (TMDB) donnent des affiches en meilleure qualité et évitent toute recherche.
 Elles proviennent de **[TMDB](https://www.themoviedb.org/)** (The Movie Database), qui les sert gratuitement. Il te faut une **clé API TMDB** gratuite : crée un compte, puis va dans *Paramètres → API*.

Il y a deux façons de s'en servir :

### Option A : dans le jeu (rien à installer)
Ouvre le jeu → ⚙️ **Réglages** → **Affiches (TMDB)**, puis colle ta clé.
Les affiches sont cherchées automatiquement au fil du jeu et gardées en mémoire sur l'appareil.
Il faut le faire une fois sur chaque appareil.

### Option B : une fois pour toutes, pour tout le monde (recommandé)
**Sans rien installer, depuis GitHub :**
1. Settings → Secrets and variables → Actions → **New repository secret** : nom `TMDB_API_KEY`, valeur = ta clé TMDB.
2. Onglet **Actions** → **Affiches (TMDB)** → **Run workflow**.
3. Le résultat arrive sur la branche `donnees/affiches-tmdb`. Le résumé du workflow liste les films introuvables. Il reste à fusionner cette branche par une pull request.

**Ou sur ton ordinateur :**
```bash
TMDB_API_KEY=ta_cle node scripts/fetch-posters.mjs
git add games/movie-posters/data/posters.json && git commit -m "Affiches" && git push
```
Le script trouve l'affiche de chacun des films et écrit son chemin TMDB dans `data/posters.json`. Ce fichier est léger et ne contient pas d'images.
Ensuite, plus aucune clé n'est nécessaire : n'importe quel appareil voit directement les affiches.
Le script signale les films introuvables ou dont l'année ne correspond pas, pour que tu puisses les vérifier.

**Option avancée : héberger toi-même des images recadrées au même format**
```bash
npm install                                         # installe sharp (traitement d'images)
TMDB_API_KEY=ta_cle node scripts/fetch-posters.mjs --download
```
Chaque affiche est téléchargée, puis recadrée au format 2:3 en 600×900 px (on garde le haut de l'affiche) dans `games/movie-posters/posters/`.
Les images sont alors stockées dans le dépôt.

Autres options : `--lang en-US` (affiches originales), `--force` (tout refaire), `--only id1,id2`, `--size 400x600`.

Dans tous les cas, le jeu affiche toutes les affiches au même format (2:3, recadrage léger via CSS).

## 📚 Livres

Une couverture s'affiche (titre français et année), il faut retrouver l'auteur en 3 essais. Après le premier raté, la couverture donne la littérature de l'auteur, après le deuxième ses initiales. Le nom de famille seul suffit. Les couvertures sont dessinées en CSS : aucune image n'est chargée. Le catalogue (`games/books/data/livres.json`) est vérifié par `tests/catalogs.test.js`.

## 🌍 Géoquizz

Une partie compte 10 pays, répartis sur tous les continents. Pour chacun, on touche la carte du monde là où on pense qu'il se trouve (zoom et déplacement possibles). L'écart est la distance entre le point et la frontière la plus proche du pays, calculée sur la sphère ; les écarts s'additionnent et donnent un score sur 100. Les contours viennent de Natural Earth (domaine public, via world-atlas) : `games/geo/data/world.json`, vérifié par `tests/catalogs.test.js`. Ses contours sont simplifiés par `python3 scripts/simplify-geo.py` (frontières communes conservées entre voisins). Aucune image ni service externe.

## 👣 Le chemin

Un jeu de mémoire : un chemin s'allume pendant 6 secondes sur une grille de 11 × 14 cases (14 × 11 en paysage), puis on le retrace case par case, du départ à l'arrivée. 5 erreurs et 3 affichages par parcours ; à la 5e erreur, un nouveau chemin est tiré. Score sur 100 (−6 par erreur, −8 par affichage supplémentaire). Le chemin est tiré au hasard, sans raccourci possible (`games/path/path.js`, testé par `tests/path.test.js`). Aucune image ni service externe : les sons sont produits par Web Audio.

## 🧩 Nonogramme

Un jeu de logique (picross) : on noircit les cases d'une grille d'après les chiffres des lignes et des colonnes, qui donnent la longueur des blocs. 3 niveaux (5 × 5, 10 × 10, 15 × 15) ; le bouton « Nouvelle grille », en haut, en tire une autre. Les grilles sont tirées au hasard et ne sont gardées que si elles se résolvent par logique, sans deviner (solution unique) : `games/nonogram/nonogram.js`, testé par `tests/nonogram.test.js`. Chronomètre et record par niveau. Aucune image ni service externe.

## 🐕 Chiens

On montre la photo d'un chien et il faut trouver sa race, parmi 110 : un QCM à 4 réponses, une seule tentative, 1 point par bonne réponse. Parties de 10 chiens, 3 niveaux (les mauvaises réponses sont plus ou moins proches de la bonne), record. Les photos sont les images principales des articles Wikipédia (Wikimedia Commons, licences libres, crédits affichés) : `data/photos.json` est rempli par le workflow « Chiens : photos » (`scripts/fetch-dog-photos.mjs`), et une photo manquante est cherchée en direct. Tirage et score dans `games/dogs/quiz.js`, testés par `tests/dogs.test.js`.

## 📣 Dans la rue

Un jeu de frise chronologique sur les mouvements sociaux : 124 grèves, révoltes et luttes (étudiants, ouvriers, antiracisme, paix, écologie, droits des femmes, droits LGBT…), en France et dans le monde, de 1789 à aujourd'hui. Une carte est posée sur la frise ; pour chaque événement résumé, on touche la période où il s'est passé (avant, entre ou après les cartes déjà posées). La frise horizontale défile au doigt et se remplit au fil de la partie. Parties de 10 cartes, score sur 10 et record. Réglages : terrain (France, monde ou les deux), année de départ (1789, 1900, 1945, 1968, 1990, 2000) et thèmes. Règles dans `games/movements/frise.js`, testées par `tests/rue.test.js`.

## ♀️ Pionnières

Faire découvrir 202 femmes célèbres ou, surtout, oubliées de l'histoire : scientifiques et naturalistes, artistes, exploratrices, aviatrices, inventrices, militantes, résistantes, sportives… On voit le portrait de chaque femme, son nom, ses dates et son domaine, et on devine ce qu'elle a accompli. Quatre réponses visibles, une seule tentative, sans points. Après la réponse, une carte biographie la présente (biographie, anecdote, crédit du portrait) ; les femmes révélées sont gardées en mémoire (« Recommencer à zéro » dans les réglages). Flèches, touches ← → ou glissement pour passer d'une femme à l'autre. Galerie des 202 portraits, et un défi Pionnières dans Compète de zinzin. Sources d'inspiration : *Savanturières* (Muséum national d'Histoire naturelle), AWARE, Les femmes de l'histoire, Parcours de pionnières. Les 202 portraits sont fournis par Yoann (`games/women/photos/`, 600 × 900 px) ; le workflow « Portraits (Pionnières) » (`scripts/fetch-pionnieres-photos.mjs`) peut compléter depuis Wikimedia Commons. Règles dans `games/women/quiz.js`, testées par `tests/pionnieres.test.js`.

## 🔎 Murdoku

Une enquête par déduction, à grilles infinies. Une victime a été retrouvée dans un bâtiment : d'après les indices de chaque suspect (« Il était à côté d’un piano », « Elle était dans la voiture-bar », « Il était plus à l’est que Lynx »…), on place tout le monde sur le plan, une seule personne par ligne et par colonne, victime comprise, jamais sur un meuble interdit. Une fois le plan vérifié, on démasque la taupe : la seule personne présente dans la pièce de la victime. 4 niveaux (Facile 4 × 4, Moyen 5 × 5, Difficile 6 × 6, Expert 7 × 7) ; on enchaîne les grilles comme on veut. Chaque grille est tirée par `games/mole/generator.js` : lieu (agence, ambassade, train de nuit, casino, manoir, base polaire), pièces, portes, fenêtres, meubles, personnages (noms de code et portraits dessinés), scénario et indices, puis le solveur de `logic.js` vérifie qu'il n'y a qu'une solution. Les 3 enquêtes d'origine (fichier « mole-hunt » de Yoann) sont la première grille des niveaux Facile, Moyen et Difficile. `tests/murdoku.test.js` vérifie 100 grilles générées.

## 🧊 Ice-block

Un puzzle de logique en solo, sur une banquise 9 × 9, en deux modes :
- **Passage** (80 banquises, minimum de 8 à 10 poussées) : les blocs de glace glissent jusqu'au premier obstacle (autre bloc, rocher ou bord). Il faut ouvrir un passage de cases libres entre la flèche blanche (l'entrée) et la flèche orange (la sortie). Une ligne orange trace alors le chemin.
- **Glissade** (100 banquises, minimum de 6 à 15 poussées) : un seul cube, qui file jusqu'au premier rocher ou au bord. S'il passe sur un trou, il tombe et revient à sa place. Il faut le faire sortir par la brèche de la flèche orange, en enchaînant les butées dans le bon ordre.

Annuler et Recommencer sont en bas de l'écran ; quand le solveur prouve une impasse, la banquise clignote en rouge. Score sur 1000 et 1 à 3 étoiles selon l'écart avec le minimum. Les images (banquise, blocs, rochers, trous, boutons, titres) viennent de planches générées avec Gemini, dans `games/ice-block/img/`.

Les banquises Passage sont générées à l'avance par `scripts/ice-block-rooms.mjs`, qui compile et lance `scripts/ice-block-gen.c` (recherche en largeur en C) ; les banquises Glissade par `scripts/ice-block-glide.mjs`. Chaque banquise est gardée avec son minimum et une solution optimale, et `tests/ice-block.test.js` les vérifie. Le défi de Compète de zinzin est une petite banquise 8 × 8 à ouvrir en 90 s.

## 🎲 Compète de zinzin

Un jeu de plateau entre équipes : on lance le dé, le pion avance, et chaque case donne un défi court tiré d'un autre jeu (affiche floutée, visage, auteur d'un livre, pays à placer, chemin à retracer, nonogramme 5 × 5, race d'un chien, accomplissement d'une pionnière, événements à placer sur la frise, Murdoku 4 × 4, banquise d'Ice-block à ouvrir) : tous les jeux de l'application ont leur défi. Tant que le défi n'est pas réussi, l'équipe reste sur la case ; pour gagner, il faut finir ses tours de plateau puis réussir 2 défis à la suite, dans 2 jeux choisis par l'équipe. On joue sur un seul téléphone ou avec un téléphone par équipe : code à 5 chiffres, salle d'attente, et tout le monde voit en direct le dé, les pions et le défi en cours. La synchronisation passe par deux relais MQTT publics (HiveMQ et EMQX), sans serveur à nous ; mqtt.js (MIT) est livré dans `games/zinzin/vendor/`. Règles dans `games/zinzin/logic.js`, testées par `tests/zinzin.test.js`. Le jeu reste toujours en avant-dernière position de l'accueil (`last: true`).

## 🧩 Morceaux et 🧒 Portraits de jeunesse (modes de Visages)

Deux modes de Visages utilisent des photos du catalogue (et non celles du joueur) :
- **Morceaux** : deviner une célébrité à partir d’une bande du visage (yeux, nez ou bouche), qui s’élargit au fil des essais ;
- **Portraits de jeunesse** : deviner une célébrité sur une photo de jeunesse.

Les photos viennent de **Wikimedia Commons** : `games/faces/morceaux/data/people.json` (Morceaux) et `jeunesse.json` (jeunesse) contiennent l’URL et les régions de découpe `[x,y,w,h]` (aucune image dans le dépôt). Pour régénérer le catalogue :

```bash
pip install requests mediapipe opencv-python-headless numpy
npm run morceaux:build          # liste seed scripts/celeb-seed.json
npm run morceaux:wikidata       # alternative : SPARQL Wikidata (peut timeout)
```

Pour les portraits de jeunesse, la liste des photos est fournie à la main dans `scripts/jeunesse-seed.json` (`name`, `file` Commons, `year` facultatif), puis :

```bash
python scripts/celeb-quiz-builder.py --jeunesse --top 300
```

Pour ajouter les **personnages historiques** (108 personnes décédées, 54 femmes et 54 hommes, listées dans `scripts/historiques-seed.json`) à la suite des célébrités de Morceaux :

```bash
npm run morceaux:historiques    # ajoute à people.json, sans toucher aux personnes déjà présentes
```

Le script écrit seulement le JSON ; le cache images reste dans `scripts/.celeb-cache/` (gitignoré).

## 🧱 Architecture (pensée pour migrer facilement)

```
index.html               Coquille : accueil + chargement des jeux
css/base.css             Thème commun (couleurs, typo, accueil)
js/app.js                Routeur par hash : #/<jeu>/<sous-page>
js/core/                 Briques réutilisables, sans dépendance
  ├─ fuzzy.js            Comparaison de réponses tolérante aux fautes
  ├─ storage.js          localStorage avec espace de noms
  └─ dom.js              Mini-helper h() pour créer le DOM + icônes
games/registry.js        Liste des jeux affichés dans l'accueil
games/movie-posters/     Le jeu « Affiches » (affiches de cinéma floutées), autonome
  ├─ index.js            Logique et vues (jeu, grille, réglages)
  ├─ posters.js          Résolution des affiches (manifest / TMDB)
  ├─ styles.css          Styles du jeu (préfixe .mp-)
  ├─ data/films.json     Les films (titre, titre original, alternatives, année, réalisateur)
  ├─ data/posters.json   Chemins des affiches (généré par le script)
  └─ SPEC.md             Spécification fonctionnelle du jeu
games/faces/             Le jeu « Visages », autonome
  ├─ index.js            Choix du mode (Morceaux ou Portraits de jeunesse)
  ├─ styles.css          Styles du choix du mode (préfixe .vz-)
  ├─ data/celebs.json    Les 300 célébrités (source des catalogues Morceaux et jeunesse)
  ├─ SPEC.md             Spécification fonctionnelle du jeu
  └─ morceaux/           Modes « Morceaux » et « Portraits de jeunesse » (chargés à la demande)
       ├─ index.js       Logique et vues (jeu, grille et crédits, réglages, debug)
       ├─ answers.js     Réponses acceptées (testé)
       ├─ framing.js     Cadrage 2:3 et inclinaison des têtes (testé)
       ├─ styles.css     Styles (préfixe .mx-)
       ├─ data/          people.json (Morceaux), jeunesse.json (jeunesse)
       └─ SPEC.md        Spécification des deux modes
games/books/             Le jeu « Livres » (retrouver l'auteur), autonome
  ├─ index.js            Logique et vues (jeu, bibliothèque, réglages)
  ├─ answers.js          Réponses acceptées : nom de famille seul, particules, fautes (testé)
  ├─ styles.css          Styles du jeu (préfixe .lv-), couvertures dessinées en CSS
  ├─ data/livres.json    Les 300 livres (titre français, année) et leurs 246 auteurs
  └─ SPEC.md             Spécification fonctionnelle du jeu
games/geo/               Le jeu « Géoquizz » (placer des pays sur la carte), autonome
  ├─ index.js            Logique et vues (partie, score final, réglages), carte SVG en Mercator
  ├─ geo.js              Distances sur la sphère, contours, tirage des pays (testé)
  ├─ styles.css          Styles du jeu (préfixe .gq-)
  ├─ data/world.json     Contours de 167 pays (Natural Earth, domaine public)
  └─ SPEC.md             Spécification fonctionnelle du jeu
games/path/              Le jeu « Le chemin » (mémoriser et retracer un chemin), autonome
  ├─ index.js            Logique et vues (partie, bilan, réglages), sons Web Audio
  ├─ path.js             Tirage du chemin et calcul du score (testé)
  ├─ styles.css          Styles du jeu (préfixe .ch-)
  └─ SPEC.md             Spécification fonctionnelle du jeu
games/nonogram/          Le jeu « Nonogramme » (picross), autonome
  ├─ index.js            Logique et vues (partie, réglages)
  ├─ nonogram.js         Tirage des grilles, indices, solveur logique (testé)
  ├─ styles.css          Styles du jeu (préfixe .ng-)
  └─ SPEC.md             Spécification fonctionnelle du jeu
games/dogs/              Le jeu « Chiens » (trouver la race d'après la photo), autonome
  ├─ index.js            Logique et vues (partie, fin de partie, toutes les races, réglages)
  ├─ quiz.js             Tirage des parties, des réponses et score (testé)
  ├─ wiki.js             Photos, auteurs et licences depuis Wikipédia et Commons (testé)
  ├─ data/chiens.json    110 races ; data/photos.json : photos (workflow « Chiens : photos »)
  ├─ styles.css          Styles du jeu (préfixe .dg-)
  └─ SPEC.md             Spécification fonctionnelle du jeu
games/movements/         Le jeu « Dans la rue » (frise des mouvements sociaux), autonome
  └─ data/evenements.json  124 événements
games/ice-block/         Le jeu « Ice-block » (banquise 9 × 9, modes Passage et Glissade), autonome
  ├─ index.js            Vues (partie, réglages), modes, impasses, score
  ├─ logic.js            Glissement, passage, glissade et trous, solveurs, score (testé)
  ├─ board.js            Plateau en images : gestes, animations, chute, ligne du passage (aussi pour Compète de zinzin)
  ├─ img/                Images WebP découpées des planches Gemini (sol, bords, blocs, rochers, trous, boutons, titres)
  ├─ worker.js           Solveur dans un Web Worker (impasses du mode Passage)
  ├─ data/rooms.json     Banquises Passage, Glissade et défis (scripts/ice-block-rooms.mjs, scripts/ice-block-glide.mjs)
  ├─ styles.css          Styles du jeu (préfixe .ib-)
  └─ SPEC.md             Spécification fonctionnelle du jeu
games/mole/              Le jeu « Murdoku » (enquête par déduction, grilles infinies), autonome
  ├─ index.js            Vues (niveau et présentation, plan, accusation, verdict, réglages)
  ├─ logic.js            Indices, solveur (solution unique), niveaux, score (testé)
  ├─ generator.js        Générateur de grilles : lieux, plans, personnages, indices (testé)
  ├─ art.js              Portraits (fixes ou générés), meubles, murs et fenêtres en SVG
  ├─ data/enquetes.json  3 enquêtes d'origine
  ├─ styles.css          Styles du jeu (préfixe .mh-)
  └─ SPEC.md             Spécification fonctionnelle du jeu
games/women/             Le jeu « Pionnières » (deviner l'accomplissement de 202 femmes), autonome
  ├─ index.js            Logique et vues (jeu, galerie, réglages)
  ├─ quiz.js             Réponses (4 visibles), ordre de jeu, dates (testé)
  ├─ data/femmes.json    202 femmes ; data/photos.json : portraits (workflow « Portraits (Pionnières) »)
  ├─ styles.css          Styles du jeu (préfixe .pn-)
  └─ SPEC.md             Spécification fonctionnelle du jeu
games/zinzin/            Le jeu « Compète de zinzin » (plateau et défis des autres jeux, multi)
  ├─ index.js            Écrans (création, rejoindre, salle d'attente, plateau, victoire), dispatch et rendu
  ├─ logic.js            État de la partie et applyAction (testé)
  ├─ challenges.js       Les sept défis, d'après les modules et catalogues des autres jeux
  ├─ net.js              Liaison MQTT sur deux relais publics
  ├─ vendor/             mqtt.js (MIT) et sa licence
  ├─ styles.css          Styles du jeu (préfixe .zz-)
  └─ SPEC.md             Spécification fonctionnelle du jeu
scripts/fetch-posters.mjs       Récupération des affiches (Node 18+)
scripts/fetch-pionnieres-photos.mjs  Portraits des Pionnières (Wikidata, Commons)
scripts/celeb-quiz-builder.py   Catalogues Morceaux et jeunesse (MediaPipe)
scripts/celeb-seed.json         Liste seed Commons pour le builder
scripts/simplify-geo.py         Simplifie les contours de la carte du Géoquizz
tests/                   Tests : tolérance aux fautes, catalogues, stockage (npm test)
CLAUDE.md                Consignes pour Claude (architecture, coordination, livraison)
SECURITY.md              Données, protections en place et règles de sécurité
.claude/agents/          Agents spécialisés : game design, UX mobile, architecture, QA, contenus,
                         performance/PWA, multijoueur, conformité, coordination des versions
```

**Contrat d'un jeu** : `games/<id>/index.js` exporte `mount(container, ctx)` et renvoie `{ update(path), destroy() }`.
`ctx` fournit `path` (le sous-chemin de l'URL), `navigate(...path)` et `home()`.
Un jeu n'utilise que `js/core/`. Pour le transposer dans une autre application, copie son dossier et `js/core/` :
- `data/films.json`, `data/celebs.json`, `data/people.json` et les `SPEC.md` peuvent être repris tels quels dans n'importe quelle technologie (React Native, Flutter, Swift…) ;
- `fuzzy.js` est du JavaScript pur, testé, que l'on peut porter facilement.

### Ajouter un jeu
1. Crée `games/mon-jeu/index.js` en respectant le contrat ci-dessus.
2. Déclare-le dans `games/registry.js`.

### Modifier la liste des films
Édite `games/movie-posters/data/films.json`. Exemple d'entrée :
```json
{ "id": "the-matrix-1999", "title": "Matrix", "year": 1999, "director": "Lana et Lilly Wachowski",
  "original": "The Matrix", "alt": ["autre titre accepté"] }
```
Toutes ces réponses sont acceptées : `title`, `original` et chaque élément de `alt`.
Pour un titre en deux parties (avec « : »), la partie avant les deux-points est aussi acceptée si elle ne désigne qu'un seul film (ex. « Kill Bill »).
La partie après les deux-points est acceptée aussi (ex. « Les Deux Tours »).
Relance ensuite `node scripts/fetch-posters.mjs` pour les nouveaux films.

### Modifier la liste des célébrités
Édite `games/faces/data/celebs.json`. Exemple d'entrée :
```json
{ "id": "omar-sy", "name": "Omar Sy", "job": "Acteur", "g": "m", "born": 1978, "alt": ["autre réponse acceptée"] }
```
Garde des `id` stables : ils servent aux catalogues Morceaux et jeunesse, et à la progression.

---

*Ce produit utilise l'API TMDB, sans être approuvé ni certifié par TMDB.*
