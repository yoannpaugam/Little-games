# 🧊 Ice-block : spécification

Ce document décrit le jeu indépendamment de la technologie, pour pouvoir le refaire dans une autre application.

## Principe
Un puzzle de logique en solo. Une salle vue de dessus a une **entrée** et une **sortie** dans ses murs, et elle est encombrée de meubles posés sur un sol glissant. Quand on pousse un meuble, il file en ligne droite jusqu'à heurter un autre meuble, un élément fixe, le personnage ou un mur, sans pouvoir s'arrêter avant. Il faut se servir des autres meubles comme butées pour **ouvrir un passage** de cases libres entre l'entrée et la sortie, avec le moins de poussées possible.

Dès que le passage existe, une **ligne dorée** part de l'entrée et rejoint la sortie en suivant le plus court chemin (80 ms par case, 2 s au plus) : la salle est réussie.

## Niveaux
| Niveau | Grille | Salles | Minimum de poussées | Meubles mobiles | Éléments fixes |
| --- | --- | --- | --- | --- | --- |
| Facile | 8 × 8 | 150 | 4 à 7 | 8 à 11 | 5 à 8 |
| Difficile | 10 × 10 | 80 | 7 à 10 | 9 à 12 | 9 à 13 |

- Le niveau se choisit en haut de l'écran (dans la colonne de droite en paysage). Chaque niveau garde sa propre salle en cours.
- Les salles sont numérotées (« Salle n° 8 · Les archives ») et rangées des plus courtes aux plus longues. **Salle suivante** passe à la suivante ; le **dé** tire une salle pas encore réussie du même niveau (si la salle en cours est commencée, il faut toucher le dé deux fois en 3 s).

## Génération des salles (à l'avance, hors de l'application)
- Script `scripts/ice-block-rooms.mjs`, qui compile et lance un générateur en C (`scripts/ice-block-gen.c`) : la recherche est trop lente en JavaScript pour le 10 × 10.
- Une salle est tirée au hasard (entrée et sortie sur deux murs différents, jamais dans un coin ; éléments fixes ; meubles mobiles), puis modifiée petit à petit (un meuble déplacé, changé, ajouté ou retiré, une porte décalée). Une modification est gardée si le minimum de poussées ne baisse pas, jusqu'à entrer dans la fourchette du niveau.
- Le minimum est calculé par une recherche en largeur, qui s'arrête au-delà de 400 000 positions. Une salle est gardée seulement si sa solution optimale fait bouger au moins 3 meubles différents. Le minimum et une solution optimale sont enregistrés.
- Le script vérifie chaque solution en JavaScript. `tests/ice-block.test.js` vérifie toutes les salles et recalcule le minimum des salles des défis et des premières salles Facile.
- Constat : beaucoup de meubles mobiles sur une grande grille font exploser le nombre de positions. Les salles difficiles ont donc moins de meubles mobiles et plus d'éléments fixes, qui donnent sa structure à la salle.

## La salle
- Un nom tiré d'une liste : Les archives, L'open space, La salle des serveurs, La bibliothèque, L'accueil, La cafétéria, La salle de réunion, Le bureau du directeur, La comptabilité, Le service courrier, La salle de pause, Le service juridique.
- **Entrée** : une porte grise avec un voyant rouge et le mot ENTRÉE. Le **personnage** vu de dessus se tient dans la case devant l'entrée.
- **Sortie** : une ouverture dorée et lumineuse, avec le mot SORTIE (écrit à la verticale sur les murs de gauche et de droite).
- **Meubles mobiles** :
  - 1 case : classeur, ordinateur, fauteuil, plante ;
  - 2 cases : bureau, petite étagère ;
  - 3 cases : grande étagère.

  Ils sont posés à l'horizontale ou à la verticale.
- **Éléments fixes** : coffre (1 case, bord à rayures jaunes et noires) et baie de serveurs (2 cases, voyants colorés). Ils portent des **équerres dorées aux quatre coins**.
- Sol bleu nuit quadrillé, murs gris. Tout est dessiné en SVG, sans image.

## Règles
- Tous les meubles mobiles se poussent dans les 4 directions, y compris en travers de leur longueur. Un meuble long qui va en travers avance d'un bloc et s'arrête dès qu'une seule de ses cases rencontre un obstacle.
- Le meuble file jusqu'à toucher un autre meuble, un élément fixe, le personnage ou un mur. L'entrée et la sortie se comportent comme des murs : un meuble ne quitte jamais la salle.
- Un meuble bloqué dans la direction choisie ne bouge pas : il fait une petite secousse, et la poussée ne compte pas.
- **Victoire** : après chaque poussée, on cherche un chemin de cases libres (haut, bas, gauche, droite) entre la case du personnage et la case devant la sortie. La case devant la sortie doit être libre.

## Geste
- Un swipe qui commence sur un meuble le choisit et le pousse. On garde la direction dominante. Un swipe plus court que 20 px (ou que 0,35 case) compte comme un simple toucher.
- Un simple toucher sur un meuble le choisit (contour doré) ou le lâche. Un swipe qui commence ailleurs dans la salle pousse le meuble choisi, ce qui aide sur les petites cases.
- Sans meuble choisi : « Touche d'abord un meuble, puis fais-le glisser. »
- Clavier : Tab pour choisir un meuble, flèches pour le pousser, Ctrl+Z (⌘Z) pour annuler.
- Animation : le meuble accélère, dépasse sa case d'arrivée de 4 px au plus, puis revient (90 ms + 50 ms par case, 360 ms au plus). Une vibration de 12 ms au choc, si l'appareil le permet et si les vibrations sont activées.

## Écran de jeu (sans défilement, de l'iPhone SE à l'ordinateur)
- **Barre du haut** : retour, « Ice-block », dé, réglages.
- **Niveaux** : Facile 8 × 8 · Difficile 10 × 10.
- **Salle** : la plus grande possible dans la place restante.
- **Ligne d'information** : « Salle n° 8 · Les archives » et **« Poussées 7 / 5 »**. Le nombre passe en orange au-delà du minimum.
- **Message** sur 2 lignes au plus : aide, indice, meuble bloqué, impasse.
- **Boutons** : **Annuler**, **Recommencer**, **Indice**, avec le nombre d'indices pris en pastille dorée.
- Le bilan et la confirmation d'indice passent par-dessus le bas de l'écran en portrait, sans changer la taille de la salle. En paysage (téléphone couché) et sur un grand écran, la salle est à gauche, les informations et les boutons à droite.

## Annuler, Recommencer, Indice, Impasse
- **Annuler** défait la dernière poussée, et le compteur redescend. Le score ne dépend que de la solution finale.
- **Recommencer** remet la salle au départ et le compteur à zéro. Les indices déjà pris restent comptés. Après une victoire, **Rejouer** remet aussi les indices à zéro.
- **Indice** : le jeu fait clignoter le meilleur meuble à pousser, dit « Indice : grande étagère vers le haut. », puis joue la poussée. Elle compte comme une poussée, et l'indice coûte en plus 25 points. Les indices sont illimités. La première fois sur l'appareil, une confirmation rappelle leur coût.
  - Si la position est sur la solution enregistrée, l'indice en joue le coup suivant, ce qui est immédiat.
  - Sinon, le solveur cherche dans un Web Worker, en examinant 300 000 positions au plus.
  - Si la recherche dépasse cette limite, l'indice ramène à la dernière position de l'historique qui suivait la solution enregistrée, et compte quand même comme un indice.
- **Impasse** : après chaque poussée qui s'écarte de la solution enregistrée, le solveur cherche en arrière-plan (150 000 positions au plus). S'il prouve qu'aucune suite n'ouvre le passage, le message dit « Impasse : le passage ne peut plus s'ouvrir. Annule ou recommence. » et le cadre clignote en rouge. Si la recherche n'aboutit pas dans la limite, rien ne s'affiche.

## Score
- Par salle, sur 1000 : **1000 − 25 par indice − 5 par poussée au-delà du minimum**, au moins 200.
- Étoiles :
  - ★★★ au minimum sans indice ;
  - ★★ jusqu'au minimum + 3, ou au minimum avec des indices ;
  - ★ au-delà.
- Bilan : « Passage ouvert ! », étoiles, « 7 poussées pour un minimum de 5 · 1 indice », score (« meilleur score ! » si on améliore une salle déjà réussie), **Rejouer** et **Salle suivante**.
- On garde le meilleur résultat de chaque salle. Statistiques par niveau : salles réussies, score moyen et salles à 3 étoiles.

## Défi dans Compète de zinzin
- Une salle **8 × 8** tirée d'un catalogue de 40 salles réservées aux défis (minimum de 3 ou 4 poussées).
- Il faut ouvrir le passage **en 90 s**, quel que soit le nombre de poussées. Le défi a Annuler et Recommencer, mais pas d'indice. Les autres téléphones voient les meubles bouger en direct.

## Réglages
Règle du jeu, légende des meubles, barème, **Vibrations**, statistiques par niveau, **Effacer mes statistiques** (confirmation en deux clics), version.

## Persistance (sur l'appareil)
`localStorage`, préfixe `little-games:ice-block:` (format version 1) :
- `settings` : `{ level: 8 | 10, haptics }` ;
- `game:<8|10>` : `{ idx, moves: "4.23.20" (meuble × 4 + direction), hints, done }`. La position se recalcule en rejouant les poussées ;
- `stats` : `{ 8: { solved, points, three }, 10: {…} }` ;
- `best` : `{ idSalle: { pushes, hints, stars, score } }` ;
- `hintConfirmed`.

## Navigation (URL)
`#/ice-block` (partie) · `#/ice-block/reglages`

## Pistes pour la suite
Salle du jour identique pour tous, plus de salles difficiles (générateur plus rapide, recherche bidirectionnelle impossible car la victoire est un ensemble de positions), éléments spéciaux (tapis qui arrêtent les meubles), course à plusieurs sur la même salle.
