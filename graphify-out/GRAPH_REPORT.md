# Graph Report - little-games  (2026-12-17)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1377 nodes · 3124 edges · 52 communities
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 39 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ea9c009a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Affiches : écran de jeu, réponses et recherche des affiches
- Workflow GitHub « Morceaux historiques »
- Livres : écran, réponses acceptées et tolérance aux fautes
- Géoquizz : carte, distances et tirage
- Scripts : affiches TMDB, version et tests des catalogues
- Workflow GitHub « Affiches (TMDB) » : étapes
- Nonogramme : grille, tirage et solveur logique
- package.json (scripts npm, dépendances)
- Spécification Visages
- Spécification Nonogramme
- Spécification Affiches de cinéma
- README
- Dans la rue : frise, tirage et écrans (avec Visages et dom.js)
- Visages : spécification Morceaux et jeunesse
- Agent ux-ui-mobile
- Agent architecte-front
- Agent curateur-contenu
- Agent game-designer
- Agent juridique-conformite
- Agent performance-pwa
- Agent qa-testeur
- Agent coordinateur-release
- Agent multijoueur
- Visages : écran Morceaux et jeunesse
- Le chemin : grille, tirage du chemin et score
- Spécification Livres
- Spécification Géoquizz
- Scripts Python : catalogue Morceaux et carte du Géoquizz
- Spécification Le chemin
- Murdoku : plan, indices, générateur et solveur
- Compète de zinzin : plateau, règles, défis et réseau
- Spécification Murdoku
- Ice-block : règles, solveur, indices et tests
- Ice-block : générateur de banquises en C
- Workflow GitHub « Chiens : photos »
- Spécification Compète de zinzin
- Spécification Dans la rue
- Pionnières : écran de jeu, réponses et galerie
- Ice-block : écran de jeu, poussées, indices et bilan
- Workflow GitHub « Portraits (Pionnières) »
- Spécification Chiens
- Ice-block : plateau en images, glissements et chute
- Spécification Ice-block
- Ice-block : script du catalogue des banquises
- Chiens : écran de jeu, tirage et photos
- Spécification Pionnières
- Ice-block : script du catalogue Glissade
- Ice-block : écran, modes, décor et réglages
- Workflow GitHub « Affiches (TMDB) »
- Workflow GitHub « Affiches (TMDB) » : relance forcée
- Script de version (set-version.mjs)
- Consignes pour Claude (CLAUDE.md)

## God Nodes (most connected - your core abstractions)
1. `h()` - 141 edges
2. `icon()` - 71 edges
3. `mount()` - 38 edges
4. `renderPlay()` - 37 edges
5. `mount()` - 31 edges
6. `renderPlay()` - 30 edges
7. `createBoard()` - 29 edges
8. `mount()` - 29 edges
9. `mount()` - 27 edges
10. `renderPlay()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `Sécurité et données (détails dans `SECURITY.md`)` --references--> `h()`  [INFERRED]
  CLAUDE.md → js/core/dom.js
- `Protections en place` --references--> `h()`  [INFERRED]
  SECURITY.md → js/core/dom.js
- `drawDie()` --calls--> `h()`  [EXTRACTED]
  games/zinzin/index.js → js/core/dom.js
- `buildAnswers()` --calls--> `normalize()`  [EXTRACTED]
  games/movie-posters/index.js → js/core/fuzzy.js
- `compact()` --calls--> `normalize()`  [EXTRACTED]
  games/movie-posters/index.js → js/core/fuzzy.js

## Import Cycles
- None detected.

## Communities (52 total, 0 thin omitted)

### Community 0 - "Affiches : écran de jeu, réponses et recherche des affiches"
Cohesion: 0.07
Nodes (60): BLUR, BLUR_STEPS, buildAnswers(), compact(), DEFAULT_SETTINGS, ensureStyles(), judge(), mount() (+52 more)

### Community 1 - "Workflow GitHub « Morceaux historiques »"
Cohesion: 0.08
Nodes (23): runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, jobs, build (+15 more)

### Community 2 - "Livres : écran, réponses acceptées et tolérance aux fautes"
Cohesion: 0.06
Nodes (51): buildAuthors(), checkAuthor(), compact(), initialsOf(), isParticle(), key(), lastTolerance(), nameParts() (+43 more)

### Community 3 - "Géoquizz : carte, distances et tirage"
Cohesion: 0.06
Nodes (64): angle(), cache, closestOnArc(), cross(), decodeRing(), distanceToCountry(), dot(), EASY (+56 more)

### Community 4 - "Scripts : affiches TMDB, version et tests des catalogues"
Cohesion: 0.11
Nodes (19): args, DOWNLOAD, downloadCropped(), fetchRetry(), FILMS, findMovie(), FORCE, GAME (+11 more)

### Community 5 - "Workflow GitHub « Affiches (TMDB) » : étapes"
Cohesion: 0.22
Nodes (9): TMDB_API_KEY, steps, env, if, name, run, uses, with (+1 more)

### Community 6 - "Nonogramme : grille, tirage et solveur logique"
Cohesion: 0.11
Nodes (46): ensureStyles(), mount(), hydrate(), listen(), loadGame(), newGame(), persist(), renderPlay() (+38 more)

### Community 7 - "package.json (scripts npm, dépendances)"
Cohesion: 0.09
Nodes (23): description, engines, node, name, optionalDependencies, sharp@^0.33.5, private, scripts (+15 more)

### Community 8 - "Spécification Visages"
Cohesion: 0.33
Nodes (5): Modes retirés (1.19.0), Navigation (URL), Pistes pour la suite, Principe, 👤 Visages : spécification

### Community 9 - "Spécification Nonogramme"
Cohesion: 0.20
Nodes (9): Navigation (URL), Niveaux, 🧩 Nonogramme : spécification, Persistance (sur l'appareil), Pistes pour la suite, Principe, Réglages, Tirage des grilles (+1 more)

### Community 10 - "Spécification Affiches de cinéma"
Cohesion: 0.18
Nodes (10): 🎬 Affiches (affiches de cinéma) : spécification, Catalogue, Grille de toutes les affiches, Navigation (URL), Persistance (sur l'appareil), Pistes pour la suite, Principe, Réglages (+2 more)

### Community 11 - "README"
Cohesion: 0.10
Nodes (20): Ajouter un jeu, 🧱 Architecture (pensée pour migrer facilement), 🐕 Chiens, 🎲 Compète de zinzin, 📣 Dans la rue, 🌍 Géoquizz, 🧊 Ice-block, 👣 Le chemin (+12 more)

### Community 12 - "Dans la rue : frise, tirage et écrans (avec Visages et dom.js)"
Cohesion: 0.07
Nodes (61): DEFAULT_SETTINGS, drawGame(), filterEvents(), GAME_CARDS, insertIndex(), isRightZone(), MIN_POOL, rng() (+53 more)

### Community 13 - "Visages : spécification Morceaux et jeunesse"
Cohesion: 0.15
Nodes (12): Catalogue, Grille de toutes les photos, Morceaux et Portraits de jeunesse : spécification, Navigation (URL), Persistance (sur l’appareil), Pistes pour la suite, Portraits de jeunesse, Principe (+4 more)

### Community 14 - "Agent ux-ui-mobile"
Cohesion: 0.33
Nodes (5): Ce que tu analyses, Ce que tu peux améliorer, Comment vérifier, Exigences de l'application, Format du rapport

### Community 15 - "Agent architecte-front"
Cohesion: 0.40
Nodes (4): Ce que tu analyses, Ce que tu peux améliorer, Format du rapport, Principes à préserver

### Community 16 - "Agent curateur-contenu"
Cohesion: 0.40
Nodes (4): Catalogues, Ce que tu analyses, Ce que tu peux améliorer, Format du rapport

### Community 17 - "Agent game-designer"
Cohesion: 0.40
Nodes (4): Ce que tu analyses, Ce que tu peux améliorer, Format du rapport, Règles

### Community 18 - "Agent juridique-conformite"
Cohesion: 0.40
Nodes (4): Ce que tu analyses, Ce que tu produis, Format du rapport, Règles déjà adoptées

### Community 19 - "Agent performance-pwa"
Cohesion: 0.40
Nodes (4): Ce que tu analyses, Ce que tu peux améliorer, Contexte, Format du rapport

### Community 20 - "Agent qa-testeur"
Cohesion: 0.40
Nodes (4): Ce que tu peux améliorer, Ce que tu vérifies à chaque passage, Format du rapport, Particularités par jeu

### Community 21 - "Agent coordinateur-release"
Cohesion: 0.50
Nodes (3): Ce que tu peux faire, Ce que tu vérifies, Format du rapport

### Community 22 - "Agent multijoueur"
Cohesion: 0.50
Nodes (3): Ce que tu produis, Contraintes, Format du rapport

### Community 23 - "Visages : écran Morceaux et jeunesse"
Cohesion: 0.08
Nodes (61): ensureStyles(), mount(), closeSub(), openSub(), renderHome(), subCard(), subCountText(), update() (+53 more)

### Community 24 - "Le chemin : grille, tirage du chemin et score"
Cohesion: 0.11
Nodes (38): createSound(), ensureStyles(), mount(), finish(), listen(), newGame(), newPath(), renderEnd() (+30 more)

### Community 25 - "Spécification Livres"
Cohesion: 0.18
Nodes (10): Bibliothèque, Catalogue, 📚 Livres : spécification, Navigation (URL), Persistance (sur l'appareil), Pistes pour la suite, Principe, Réglages (+2 more)

### Community 26 - "Spécification Géoquizz"
Cohesion: 0.17
Nodes (11): Calcul, Carte, 🌍 Géoquizz : spécification, Navigation (URL), Persistance (sur l'appareil), Pistes pour la suite, Principe, Réglages (+3 more)

### Community 27 - "Scripts Python : catalogue Morceaux et carte du Géoquizz"
Cohesion: 0.05
Nodes (42): box_of(), check_quality(), commons_search_files(), download(), download_all(), ensure_model(), fetch_licences_and_urls(), file_title() (+34 more)

### Community 28 - "Spécification Le chemin"
Cohesion: 0.18
Nodes (10): Différences avec le fichier d'origine, Grille et chemin, 👣 Le chemin : spécification, Navigation (URL), Persistance (sur l'appareil), Pistes pour la suite, Principe, Réglages (+2 more)

### Community 29 - "Murdoku : plan, indices, générateur et solveur"
Cohesion: 0.05
Nodes (94): rng(), ART, AV, avatar(), furniture(), makeLook(), PAL, walls() (+86 more)

### Community 30 - "Compète de zinzin : plateau, règles, défis et réseau"
Cohesion: 0.05
Nodes (84): GAMES, loadCatalogs(), mountChallenge(), pick(), CID, DEFAULTS, ensureStyles(), mount() (+76 more)

### Community 31 - "Spécification Murdoku"
Cohesion: 0.15
Nodes (12): Dessins, Génération d'une grille, 🔎 Murdoku : spécification, Navigation (URL), Niveaux, Persistance (sur l'appareil), Pistes pour la suite, Principe (+4 more)

### Community 32 - "Ice-block : règles, solveur, indices et tests"
Cohesion: 0.10
Nodes (31): ask(), loadRooms(), localSolve(), pending, store, wait(), cellsOf(), DC (+23 more)

### Community 33 - "Ice-block : générateur de banquises en C"
Cohesion: 0.20
Nodes (20): countMobile(), door(), drawRoom(), evaluate(), irand(), isOpen(), main(), mutate() (+12 more)

### Community 34 - "Workflow GitHub « Chiens : photos »"
Cohesion: 0.07
Nodes (27): default, description, type, concurrency, cancel-in-progress, group, all, jobs (+19 more)

### Community 35 - "Spécification Compète de zinzin"
Cohesion: 0.14
Nodes (13): Architecture, 🎲 Compète de zinzin : spécification, Créer une partie, Les défis, Multi : un téléphone par équipe, Navigation (URL), Persistance (sur l'appareil), Pistes pour la suite (+5 more)

### Community 36 - "Spécification Dans la rue"
Cohesion: 0.17
Nodes (11): Catalogue, 📣 Dans la rue : spécification, Navigation (URL), Persistance (sur l'appareil), Pistes pour la suite, Principe, Réglages de la partie, Réglages (page) (+3 more)

### Community 37 - "Pionnières : écran de jeu, réponses et galerie"
Cohesion: 0.13
Nodes (35): DEFAULT_SETTINGS, ensureStyles(), LETTERS, mount(), computeOrder(), later(), onKey(), portrait() (+27 more)

### Community 38 - "Ice-block : écran de jeu, poussées, indices et bilan"
Cohesion: 0.33
Nodes (20): imgBtn(), persist(), renderPlay(), checkImpasse(), clearImpasse(), goTo(), hint(), restart() (+12 more)

### Community 39 - "Workflow GitHub « Portraits (Pionnières) »"
Cohesion: 0.06
Nodes (39): default, description, type, force, jobs, photos, name, on (+31 more)

### Community 40 - "Spécification Chiens"
Cohesion: 0.14
Nodes (13): Catalogue, 🐕 Chiens : spécification, Fin de partie, Mauvaises réponses (niveaux), Navigation (URL), Persistance (sur l'appareil), Photos, Pistes pour la suite (+5 more)

### Community 41 - "Ice-block : plateau en images, glissements et chute"
Cohesion: 0.11
Nodes (26): BUTTONS, createBoard(), arrowCenter(), buzz(), drawPath(), fit(), glideEl(), layout() (+18 more)

### Community 42 - "Spécification Ice-block"
Cohesion: 0.10
Nodes (19): Annuler, Recommencer, Indice, Impasse, Défi dans Compète de zinzin, Geste, Génération des banquises (à l'avance, hors de l'application), Historique, 🧊 Ice-block : spécification, La banquise (direction artistique), Mode Glissade (+11 more)

### Community 43 - "Ice-block : script du catalogue des banquises"
Cohesion: 0.19
Nodes (9): isOpen(), prepare(), args, bin, build(), OUT, PLANS, rng() (+1 more)

### Community 44 - "Chiens : écran de jeu, tirage et photos"
Cohesion: 0.08
Nodes (45): DEFAULT_SETTINGS, ensureStyles(), mount(), onKey(), photo(), renderBreeds(), renderEnd(), renderPlay() (+37 more)

### Community 45 - "Spécification Pionnières"
Cohesion: 0.15
Nodes (12): Catalogue, Compète de zinzin, Galerie, Navigation (URL), Ordre, Persistance (sur l'appareil), ♀️ Pionnières : spécification, Pistes pour la suite (+4 more)

### Community 46 - "Ice-block : script du catalogue Glissade"
Cohesion: 0.14
Nodes (12): ROOM_NAMES, buckets, data, dist, int(), lines, ordered, OUT (+4 more)

### Community 47 - "Ice-block : écran, modes, décor et réglages"
Cohesion: 0.18
Nodes (22): IMG(), mount(), decor(), listen(), loadGame(), render(), renderSettings(), resetView() (+14 more)

### Community 48 - "Workflow GitHub « Affiches (TMDB) »"
Cohesion: 0.29
Nodes (6): jobs, posters, name, permissions, contents, runs-on

### Community 49 - "Workflow GitHub « Affiches (TMDB) » : relance forcée"
Cohesion: 0.29
Nodes (7): default, description, type, force, on, workflow_dispatch, inputs

### Community 50 - "Script de version (set-version.mjs)"
Cohesion: 0.29
Nodes (4): pkg, pkgPath, ROOT, walk()

### Community 51 - "Consignes pour Claude (CLAUDE.md)"
Cohesion: 0.22
Nodes (8): Agents, Architecture, Carte du code (Graphify), Contrat d'un jeu, Little Games : consignes pour Claude, Livraison (règle de Yoann), Règles de coordination, Sécurité et données (détails dans `SECURITY.md`)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `h()` connect `Dans la rue : frise, tirage et écrans (avec Visages et dom.js)` to `Ice-block : règles, solveur, indices et tests`, `Affiches : écran de jeu, réponses et recherche des affiches`, `Livres : écran, réponses acceptées et tolérance aux fautes`, `Géoquizz : carte, distances et tirage`, `Pionnières : écran de jeu, réponses et galerie`, `Ice-block : écran de jeu, poussées, indices et bilan`, `Nonogramme : grille, tirage et solveur logique`, `Ice-block : plateau en images, glissements et chute`, `Chiens : écran de jeu, tirage et photos`, `Ice-block : écran, modes, décor et réglages`, `Consignes pour Claude (CLAUDE.md)`, `Visages : écran Morceaux et jeunesse`, `Le chemin : grille, tirage du chemin et score`, `Murdoku : plan, indices, générateur et solveur`, `Compète de zinzin : plateau, règles, défis et réseau`?**
  _High betweenness centrality (0.200) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `h()` (e.g. with `Sécurité et données (détails dans `SECURITY.md`)` and `Protections en place`) actually correct?**
  _`h()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `Affiches : écran de jeu, réponses et recherche des affiches` be split into smaller, more focused modules?**
  _Cohesion score 0.07093253968253968 - nodes in this community are weakly interconnected._
- **Why does `icon()` connect `Géoquizz : carte, distances et tirage` to `Ice-block : règles, solveur, indices et tests`, `Affiches : écran de jeu, réponses et recherche des affiches`, `Livres : écran, réponses acceptées et tolérance aux fautes`, `Pionnières : écran de jeu, réponses et galerie`, `Ice-block : écran de jeu, poussées, indices et bilan`, `Nonogramme : grille, tirage et solveur logique`, `Chiens : écran de jeu, tirage et photos`, `Dans la rue : frise, tirage et écrans (avec Visages et dom.js)`, `Ice-block : écran, modes, décor et réglages`, `Visages : écran Morceaux et jeunesse`, `Le chemin : grille, tirage du chemin et score`, `Murdoku : plan, indices, générateur et solveur`, `Compète de zinzin : plateau, règles, défis et réseau`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `Workflow GitHub « Morceaux historiques »` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Why does `createBoard()` connect `Ice-block : plateau en images, glissements et chute` to `Ice-block : règles, solveur, indices et tests`, `Ice-block : écran de jeu, poussées, indices et bilan`, `Ice-block : script du catalogue des banquises`, `Dans la rue : frise, tirage et écrans (avec Visages et dom.js)`, `Ice-block : écran, modes, décor et réglages`, `Murdoku : plan, indices, générateur et solveur`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `Livres : écran, réponses acceptées et tolérance aux fautes` be split into smaller, more focused modules?**
  _Cohesion score 0.05924978687127025 - nodes in this community are weakly interconnected._