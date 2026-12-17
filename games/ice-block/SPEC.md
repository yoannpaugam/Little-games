# 🧊 Ice-block : spécification

Ce document décrit le jeu indépendamment de la technologie, pour pouvoir le refaire dans une autre application.

## Principe
Un puzzle de logique en solo. Une banquise quadrillée flotte sur la mer, avec des **blocs de glace** qui glissent et des **rochers** qui ne bougent jamais. Une **flèche blanche** marque l'entrée, une **flèche orange** la sortie. Quand on pousse un bloc, il file en ligne droite jusqu'à heurter un autre bloc, un rocher ou le bord de la banquise, sans pouvoir s'arrêter avant. Il faut se servir des autres blocs et des rochers comme butées pour **ouvrir un passage** de cases libres entre l'entrée et la sortie, avec le moins de poussées possible.

Dès que le passage existe, une **ligne orange** part de la flèche d'entrée et rejoint la flèche de sortie en suivant le plus court chemin (80 ms par case, 2 s au plus) : la banquise est réussie.

Depuis la 1.62.0, ce thème « banquise » remplace les salles de bureau de la 1.61.0 (meubles, personnage et portes). La direction artistique vient d'une image de référence que Yoann a générée avec Gemini.

## Niveaux
| Niveau | Grille | Banquises | Minimum de poussées | Blocs de glace | Rochers |
| --- | --- | --- | --- | --- | --- |
| Facile | 8 × 8 | 120 | 5 à 8 | 5 à 8 | 7 à 11 |
| Difficile | 10 × 10 | 50 | 10 à 13 (45 à 10) | 6 à 10 | 10 à 18 |

- Le niveau se choisit en haut de l'écran (dans la colonne de droite en paysage). Chaque niveau garde sa propre banquise en cours.
- Les banquises portent un nom de lieu polaire et un numéro (« Cap Nord · n° 8 »). Elles sont rangées des plus courtes aux plus longues.
  - **Banquise suivante** passe à la suivante.
  - Le **dé** tire une banquise pas encore réussie du même niveau. Si la banquise en cours est commencée, il faut toucher le dé deux fois en 3 s.

## Génération des banquises (à l'avance, hors de l'application)
- Script `scripts/ice-block-rooms.mjs`, qui compile et lance un générateur en C (`scripts/ice-block-gen.c`) : la recherche est trop lente en JavaScript pour le 10 × 10.
- Une banquise est tirée au hasard : entrée et sortie sur deux bords différents, jamais dans un coin, puis les rochers et les blocs. Elle est ensuite modifiée petit à petit : un bloc déplacé, changé, ajouté ou retiré, une flèche décalée.
  - Une modification est gardée si le minimum de poussées ne baisse pas, jusqu'à entrer dans la fourchette du niveau.
  - Le minimum est calculé par une recherche en largeur, limitée à 1 million de positions en 8 × 8 et 2 millions en 10 × 10.
  - Une banquise est gardée seulement si sa solution optimale fait bouger au moins 3 blocs différents. Le minimum et une solution optimale sont enregistrés.
- Le script vérifie chaque solution en JavaScript. `tests/ice-block.test.js` vérifie toutes les banquises et recalcule le minimum des banquises des défis et des premières banquises Facile.
- Constat : beaucoup de blocs mobiles font exploser le nombre de positions, et les solutions restent courtes. Pour des banquises difficiles, il faut **peu de blocs et beaucoup de rochers** : les rochers structurent la banquise, et chaque bloc a peu d'arrêts possibles.

## La banquise (direction artistique)
- **Mer** bleu-pétrole (#164867), avec des plaques de glace qui flottent.
- **Banquise** : bord blanc et épais (#EEF9FE) au contour irrégulier, avec une ombre sous l'eau (#7FB4CC). Le sol est bleu très clair (#D6EEF9), avec une grille bien visible (#A9D3E6) et quelques fissures fines.
- **Blocs de glace** (mobiles), de 1, 2 ou 3 cases, à l'horizontale ou à la verticale : glace claire et vitrée, liseré blanc et reflet en biais. Leurs noms : glaçon, bloc de glace, grand bloc de glace.
- **Rochers** (fixes), de 1 ou 2 cases : gris, anguleux, avec des plaques de neige.
- **Entrée et sortie** : une brèche dans le bord de la banquise, avec une flèche dans l'eau. La flèche d'entrée est blanche et pointe vers la banquise. La flèche de sortie est orange (#FF9A3C) et pointe vers le large.
- **Police** : Fredoka, ronde, chargée depuis Google Fonts.
  - Le titre « Ice-block » est blanc glacé, avec un relief bleu.
  - Les boutons sont givrés (dégradé blanc-bleu, liseré blanc). Le bouton Indice est bleu foncé, avec une icône jaune.

## Règles
- Tous les blocs se poussent dans les 4 directions, y compris en travers de leur longueur. Un bloc long qui va en travers avance d'un bloc, et s'arrête dès qu'une seule de ses cases rencontre un obstacle.
- Le bloc file jusqu'à toucher un autre bloc, un rocher ou le bord. Il ne quitte jamais la banquise, pas même par une brèche.
- **La case devant chaque flèche est une case comme les autres.** Un bloc peut s'y arrêter, mais le passage n'est ouvert que si la case d'entrée et la case de sortie sont libres.
- Un bloc bloqué dans la direction choisie ne bouge pas : il fait une petite secousse, et la poussée ne compte pas.
- **Victoire** : après chaque poussée, on cherche un chemin de cases libres (haut, bas, gauche, droite) entre la case d'entrée et la case de sortie.

## Geste
- Un swipe qui commence sur un bloc le choisit et le pousse. On garde la direction dominante. Un swipe plus court que 20 px (ou que 0,35 case) compte comme un simple toucher.
- Un simple toucher sur un bloc le choisit (contour orange) ou le lâche. Un swipe qui commence ailleurs sur la banquise pousse le bloc choisi.
- Clavier : Tab pour choisir un bloc, flèches pour le pousser, Ctrl+Z (⌘Z) pour annuler.
- Animation : le bloc accélère, dépasse sa case d'arrivée de 4 px au plus, puis revient (90 ms + 50 ms par case, 360 ms au plus). Une vibration de 12 ms se fait sentir au choc, si l'appareil le permet et si les vibrations sont activées.

## Écran de jeu (sans défilement, de l'iPhone SE à l'ordinateur)
- **Barre du haut** : retour, titre « Ice-block » au centre, dé, réglages.
- **Niveaux** : Facile 8 × 8 · Difficile 10 × 10.
- **Banquise** : la plus grande possible dans la place restante.
- Sous la banquise :
  - « Cap Nord · n° 8 » et **« Poussées 7 / 5 »**. Le nombre de poussées passe en orange au-delà du minimum ;
  - un **message** de 2 lignes au plus : aide, indice, bloc bloqué, impasse ;
  - les boutons **Annuler**, **Recommencer** et **Indice**, avec le nombre d'indices pris dans une pastille orange.
- Le bilan et la confirmation d'indice sont une carte givrée. En portrait, elle passe par-dessus le bas de l'écran, sans changer la taille de la banquise. En paysage et sur un grand écran, elle reste dans la colonne de droite.

## Annuler, Recommencer, Indice, Impasse
- **Annuler** défait la dernière poussée, et le compteur redescend. Le score ne dépend que de la solution finale.
- **Recommencer** remet la banquise au départ et le compteur à zéro. Les indices déjà pris restent comptés. Après une victoire, **Rejouer** remet aussi les indices à zéro.
- **Indice** : le bloc à pousser clignote, le message dit « Indice : grand bloc de glace vers la gauche. », puis le jeu joue la poussée. Elle compte comme une poussée, et l'indice coûte en plus 25 points. Les indices sont illimités. La première fois sur l'appareil, une confirmation rappelle leur coût.
  - Si la position est sur la solution enregistrée, l'indice en joue le coup suivant.
  - Sinon, le solveur cherche dans un Web Worker, en examinant 300 000 positions au plus.
  - Si la recherche dépasse cette limite, l'indice ramène à la dernière position qui suivait la solution enregistrée.
- **Impasse** : après chaque poussée qui s'écarte de la solution enregistrée, le solveur cherche en arrière-plan (150 000 positions au plus). S'il prouve qu'aucune suite n'ouvre le passage, le message dit « Impasse : le passage ne peut plus s'ouvrir. Annule ou recommence. » et la banquise clignote en rouge.

## Score
- Par banquise, sur 1000 : **1000 − 25 par indice − 5 par poussée au-delà du minimum**, au moins 200.
- Étoiles :
  - ★★★ au minimum sans indice ;
  - ★★ jusqu'au minimum + 3, ou au minimum avec des indices ;
  - ★ au-delà.
- Bilan : « Passage ouvert ! », étoiles, « 7 poussées pour un minimum de 5 · 1 indice », score (« meilleur score ! » si on améliore une banquise déjà réussie), **Rejouer** et **Banquise suivante**.
- On garde le meilleur résultat de chaque banquise. Statistiques par niveau : banquises réussies, score moyen, banquises à 3 étoiles.

## Défi dans Compète de zinzin
- Une banquise **8 × 8** tirée d'un catalogue de 40 banquises réservées aux défis (minimum de 3 ou 4 poussées).
- Il faut ouvrir le passage **en 90 s**, quel que soit le nombre de poussées. Le défi a Annuler et Recommencer, mais pas d'indice. Les autres téléphones voient les blocs bouger en direct.

## Réglages
Règle du jeu, légende des blocs et des rochers, barème, **Vibrations**, statistiques par niveau, **Effacer mes statistiques** (confirmation en deux clics), version.

## Persistance (sur l'appareil)
`localStorage`, préfixe `little-games:ice-block:`, format version 2 :
- `settings` : `{ level: 8 | 10, haptics }` ;
- `game:<8|10>` : `{ idx, moves: "4.23.20" (bloc × 4 + direction), hints, done }`. La position se recalcule en rejouant les poussées ;
- `stats` : `{ 8: { solved, points, three }, 10: {…} }` ;
- `best` : `{ idBanquise: { pushes, hints, stars, score } }` (identifiants `b8-12`, `b10-3`) ;
- `hintConfirmed`.

Le passage du format 1 (salles de bureau) au format 2 efface `game:*`, `best` et `stats`, qui ne correspondent plus au nouveau catalogue. `settings` et `hintConfirmed` sont gardés.

## Navigation (URL)
`#/ice-block` (partie) · `#/ice-block/reglages`

## Pistes pour la suite
Banquise du jour identique pour tous, niveau Expert (12 × 12), plus de banquises difficiles (générateur plus rapide), éléments spéciaux (trous d'eau où un bloc coule, neige qui arrête un bloc), course à plusieurs sur la même banquise.
