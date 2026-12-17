# 🧊 Ice-block : spécification

Ce document décrit le jeu indépendamment de la technologie, pour pouvoir le refaire dans une autre application.

## Principe
Un puzzle de logique en solo, sur une banquise **9 × 9**, en deux modes : **Passage** (pousser des blocs pour ouvrir un chemin) et **Glissade** (faire sortir un cube unique sans le faire tomber dans les trous).

### Mode Passage
Une banquise quadrillée flotte sur la mer, avec des **blocs de glace** qui glissent et des **rochers** qui ne bougent jamais. Une **flèche blanche** marque l'entrée, une **flèche orange** la sortie. Quand on pousse un bloc, il file en ligne droite jusqu'à heurter un autre bloc, un rocher ou le bord de la banquise, sans pouvoir s'arrêter avant. Il faut se servir des autres blocs et des rochers comme butées pour **ouvrir un passage** de cases libres entre l'entrée et la sortie, avec le moins de poussées possible.

Dès que le passage existe, une **ligne orange** part de la flèche d'entrée et rejoint la flèche de sortie en suivant le plus court chemin (80 ms par case, 2 s au plus) : la banquise est réussie.

### Mode Glissade
Un **seul cube de glace** part de la flèche blanche. On le fait glisser dans une direction : il file jusqu'au premier **rocher** ou au **bord**. La banquise est percée de **trous** : si le cube passe sur un trou, il tombe (il coule, des ronds se forment dans l'eau), puis il réapparaît là où il était, et la poussée compte. Pour gagner, il faut amener le cube sur la case de sortie et le faire glisser vers la brèche de la flèche orange : il quitte la banquise. Il faut donc enchaîner les butées dans le bon ordre.

### Historique
1.61.0 : salles de bureau (meubles, personnage, portes). 1.62.0 : thème banquise dessiné en CSS, deux niveaux 8 × 8 et 10 × 10. **1.63.0** : planches graphiques générées par Yoann avec Gemini, deux modes sur 9 × 9.

## Modes
| Mode | Grille | Banquises | Minimum de poussées | Éléments |
| --- | --- | --- | --- | --- |
| Passage | 9 × 9 | 80 | 8 à 10 (62 à 8) | 5 à 9 blocs de glace, 8 à 14 rochers |
| Glissade | 9 × 9 | 100 | 6 à 15 (10 par valeur) | 1 cube, 9 à 16 rochers, 6 à 12 trous |

- Le mode se choisit dans une pilule en haut de l'écran (dans la colonne de droite en paysage). Chaque mode garde sa propre banquise en cours.
- Les banquises portent un nom de lieu polaire et un numéro (« Cap Nord · n° 8 »). Elles sont rangées des plus courtes aux plus longues.
  - **Banquise suivante** passe à la suivante.
  - Le **dé** tire une banquise pas encore réussie du même mode. Si la banquise en cours est commencée, il faut toucher le dé deux fois en 3 s.

## Génération des banquises (à l'avance, hors de l'application)
- **Passage** : script `scripts/ice-block-rooms.mjs`, qui compile et lance un générateur en C (`scripts/ice-block-gen.c`) : la recherche est trop lente en JavaScript. L'option `--parts=f1,f2` reprend des banquises déjà sorties du générateur.
- Une banquise est tirée au hasard : entrée et sortie sur deux bords différents, jamais dans un coin, puis les rochers et les blocs. Elle est ensuite modifiée petit à petit : un bloc déplacé, changé, ajouté ou retiré, une flèche décalée.
  - Une modification est gardée si le minimum de poussées ne baisse pas, jusqu'à entrer dans la fourchette du niveau.
  - Le minimum est calculé par une recherche en largeur, limitée à 1,5 million de positions.
  - Une banquise est gardée seulement si sa solution optimale fait bouger au moins 3 blocs différents. Le minimum et une solution optimale sont enregistrés.
- Le script vérifie chaque solution en JavaScript. `tests/ice-block.test.js` vérifie toutes les banquises et recalcule le minimum des banquises des défis et des premières banquises Passage.
- **Glissade** : script `scripts/ice-block-glide.mjs` (JavaScript, quelques secondes). Rochers et trous tirés au hasard, minimum calculé par une recherche en largeur (les chutes ne mènent nulle part), banquises gardées par paliers de minimum, 10 par valeur de 6 à 15. Le test recalcule le minimum de toutes.
- Constat : beaucoup de blocs mobiles font exploser le nombre de positions, et les solutions restent courtes. Pour des banquises difficiles, il faut **peu de blocs et beaucoup de rochers** : les rochers structurent la banquise, et chaque bloc a peu d'arrêts possibles.

## La banquise (direction artistique)
- Toutes les images viennent de **planches générées par Yoann avec Gemini** (fond magenta), découpées et nettoyées (détourage, teintes violettes ramenées au bleu), puis enregistrées en WebP dans `img/` (54 images, 440 Ko).
- **Mer** : texture d'eau sombre répétée, avec des plaques de glace et un petit cube qui dérivent lentement autour (décor).
- **Banquise** : une couronne de bord (4 coins, 4 bords) autour de 9 × 9 cases de sol, avec une grille fine par-dessus. Les flèches sont posées **sur les cases de bord** les plus proches, dans une brèche, pour que la banquise reste centrée sur le téléphone.
- **Blocs de glace** (Passage) de 1, 2 ou 3 cases ; **rochers** de 1 case (4 dessins) ou 2 cases.
- **Trous** (4 dessins, depuis la 1.64.0) : chaque trou est une **case de sol complète**, avec le trou creusé dedans (tranche de glace visible sur la paroi, fissures jusqu'aux bords, petits éclats). Elle remplace la case de sol, à la même taille, pour que le trou fasse partie de la banquise au lieu d'être posé dessus. Animation de chute en 4 cases (le cube bascule, s'enfonce, disparaît, puis des ronds dans l'eau).
- **Flèche d'entrée** blanche, **flèche de sortie** orange (#FF9A3C).
- **Titres en image** : logo « Ice-block », « Niveau réussi ! », « Impasse », « Réglages ».
- **Boutons dessinés** Annuler, Recommencer, Indice, chacun avec un état pressé et un état désactivé.
- **Police** : Fredoka, ronde, chargée depuis Google Fonts (« Poussées 3 / 8 », pilule des modes, messages).

## Règles du mode Passage
- Tous les blocs se poussent dans les 4 directions, y compris en travers de leur longueur. Un bloc long qui va en travers avance d'un bloc, et s'arrête dès qu'une seule de ses cases rencontre un obstacle.
- Le bloc file jusqu'à toucher un autre bloc, un rocher ou le bord. Il ne quitte jamais la banquise, pas même par une brèche.
- **La case devant chaque flèche est une case comme les autres.** Un bloc peut s'y arrêter, mais le passage n'est ouvert que si la case d'entrée et la case de sortie sont libres.
- Un bloc bloqué dans la direction choisie ne bouge pas : il fait une petite secousse, et la poussée ne compte pas.
- **Victoire** : après chaque poussée, on cherche un chemin de cases libres (haut, bas, gauche, droite) entre la case d'entrée et la case de sortie.

## Règles du mode Glissade
- Le cube part de la case devant la flèche d'entrée. Rochers et trous ne bougent jamais.
- Le cube file jusqu'au rocher suivant ou au bord. S'il passe sur un trou, il tombe : il revient à sa case de départ, la poussée compte et peut s'annuler.
- Le cube ne quitte la banquise que par la brèche de sortie : depuis la case de sortie, en glissant vers la flèche orange. Ailleurs, le bord l'arrête.
- Contre un obstacle dans la direction choisie, rien ne bouge (petite secousse, la poussée ne compte pas).

## Geste
- Un swipe qui commence sur un bloc le choisit et le pousse. On garde la direction dominante. Un swipe plus court que 20 px (ou que 0,35 case) compte comme un simple toucher.
- Un simple toucher sur un bloc le choisit (contour orange) ou le lâche. Un swipe qui commence ailleurs sur la banquise pousse le bloc choisi.
- En Glissade, un swipe n'importe où sur la banquise fait partir le cube.
- Clavier : Tab pour choisir un bloc (ou la banquise en Glissade), flèches pour pousser, Ctrl+Z (⌘Z) pour annuler.
- Animation : le bloc accélère, dépasse sa case d'arrivée de 4 px au plus, puis revient (90 ms + 50 ms par case, 360 ms au plus). Une vibration de 12 ms se fait sentir au choc, si l'appareil le permet et si les vibrations sont activées.

## Écran de jeu (sans défilement, de l'iPhone SE à l'ordinateur)
- **Barre du haut** : retour, logo « Ice-block » au centre, dé, réglages.
- **Modes** : pilule Passage · Glissade.
- **Banquise** : la plus grande possible dans la place restante.
- Sous la banquise :
  - « Cap Nord · n° 8 » et **« Poussées 7 / 5 »**. Le nombre de poussées passe en orange au-delà du minimum ;
  - un **message** de 2 lignes au plus : aide, indice, bloc bloqué, impasse ;
  - les boutons dessinés sur deux rangées, **Annuler** et **Recommencer**, puis **Indice** au centre, avec le nombre d'indices pris dans une pastille orange. Ils sont remontés au-dessus du bas de l'écran. Sur un petit écran (hauteur 640 px au plus), ils tiennent sur une seule rangée.
- Le bilan et la confirmation d'indice sont une carte givrée. En portrait, elle passe par-dessus le bas de l'écran, sans changer la taille de la banquise. En paysage et sur un grand écran, elle reste dans la colonne de droite.

## Annuler, Recommencer, Indice, Impasse
- **Annuler** défait la dernière poussée, et le compteur redescend. Le score ne dépend que de la solution finale.
- **Recommencer** remet la banquise au départ et le compteur à zéro. Les indices déjà pris restent comptés. Après une victoire, **Rejouer** remet aussi les indices à zéro.
- **Indice** : le bloc à pousser clignote, le message dit « Indice : grand bloc de glace vers la gauche. », puis le jeu joue la poussée. Elle compte comme une poussée, et l'indice coûte en plus 25 points. Les indices sont illimités. La première fois sur l'appareil, une confirmation rappelle leur coût.
  - Si la position est sur la solution enregistrée, l'indice en joue le coup suivant.
  - Sinon, le solveur cherche dans un Web Worker, en examinant 300 000 positions au plus.
  - Si la recherche dépasse cette limite, l'indice ramène à la dernière position qui suivait la solution enregistrée.
- En Glissade, l'indice et l'impasse sont calculés tout de suite (la recherche est instantanée) : le message dit « Indice : fais glisser le cube vers la gauche. ».
- **Impasse** : après chaque poussée qui s'écarte de la solution enregistrée, le solveur cherche en arrière-plan (150 000 positions au plus). S'il prouve qu'aucune suite n'ouvre le passage, une carte « Impasse » (titre en image) propose Annuler et Recommencer, et la banquise clignote en rouge.

## Score
- Par banquise, sur 1000 : **1000 − 25 par indice − 5 par poussée au-delà du minimum**, au moins 200.
- Étoiles :
  - ★★★ au minimum sans indice ;
  - ★★ jusqu'au minimum + 3, ou au minimum avec des indices ;
  - ★ au-delà.
- Bilan : titre en image « Niveau réussi ! », étoiles, « 7 poussées pour un minimum de 5 · 1 indice », score (« meilleur score ! » si on améliore une banquise déjà réussie), **Rejouer** et **Banquise suivante**.
- On garde le meilleur résultat de chaque banquise. Statistiques par mode : banquises réussies, score moyen, banquises à 3 étoiles.

## Défi dans Compète de zinzin
- Une banquise **8 × 8** tirée d'un catalogue de 40 banquises réservées aux défis (minimum de 3 ou 4 poussées).
- Il faut ouvrir le passage **en 90 s**, quel que soit le nombre de poussées. Le défi a Annuler et Recommencer, mais pas d'indice. Les autres téléphones voient les blocs bouger en direct.

## Réglages
Règle des deux modes, légende (blocs, rochers, trou, cube), barème, **Vibrations**, statistiques par mode, **Effacer mes statistiques** (confirmation en deux clics), version.

## Persistance (sur l'appareil)
`localStorage`, préfixe `little-games:ice-block:`, format version 3 :
- `settings` : `{ mode: 'passage' | 'glissade', haptics }` ;
- `game:passage` : `{ idx, moves: "4.23.20" (bloc × 4 + direction), hints, done }`. La position se recalcule en rejouant les poussées ;
- `game:glissade` : `{ idx, moves: "0.3.1" (directions, chutes comprises), hints, done }` ;
- `stats` : `{ passage: { solved, points, three }, glissade: {…} }` ;
- `best` : `{ idBanquise: { pushes, hints, stars, score } }` (identifiants `p-12`, `g-3`) ;
- `hintConfirmed`.

Chaque changement de format (1 → 2, 2 → 3) efface `game:*`, `best` et `stats`, qui ne correspondent plus au nouveau catalogue. Au passage au format 3, `settings` devient `{ mode: 'passage', haptics }`. `hintConfirmed` est gardé.

## Navigation (URL)
`#/ice-block` (partie) · `#/ice-block/reglages`

## Pistes pour la suite
Banquise du jour identique pour tous, Passage plus difficile (minimum 11 et plus, générateur plus rapide), défi Glissade dans Compète de zinzin, neige qui arrête un bloc, course à plusieurs sur la même banquise.
