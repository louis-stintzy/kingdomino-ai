# Kingdomino AI — Roadmap

> Document vivant du projet. Dernière mise à jour : 2026-12-15.
>
> **Source de vérité :** les lots indiqués comme terminés correspondent aux PR fusionnées dans `main`. Les lots à venir sont des intentions, susceptibles de changer. L'activité de réflexion et de planification peut exister sans commit.

## Vision

Créer une adaptation web 2D de Kingdomino, avec moteur de règles réutilisable, plusieurs modes de jeu (humain / humain, humain / IA, conseiller pour une partie physique, IA / IA), simulation reproductible et expérimentation progressive d'algorithmes d'IA.

## Périmètre initial et conventions

- **V1 :** deux joueurs, deux pions par joueur, royaumes de 7 × 7 cases.
- **Catalogue :** 60 dominos issus du jeu de base et de l'extension Age of Giants, sans mécanique des géants dans un premier temps. L'inventaire a été migré, mais n'a pas encore été intégralement vérifié contre une référence indépendante.
- **Premier draft :** mélange des quatre pions, conformément à la variante que nous avons choisie ; les dominos présentés sont classés par ordre croissant.
- **Manches :** choix des dominos, puis pose suivant l'ordre déterminé par la sélection précédente. Prévoir la dernière manche sans nouvelle sélection.
- **Bonus futurs :** deux cartes de défi tirées au hasard, dont Local Business, Four Corners, Harmony, Middle Kingdom et Lost Corner. Le catalogue complet et les règles détaillées seront spécifiés avant leur implémentation.
- **Évolutivité :** tailles 5 × 5, davantage de joueurs et variantes d'IA à envisager ultérieurement.

## Architecture retenue

- Monorepo npm workspaces, TypeScript.
- `packages/game-core` : domaine et règles, fonctions pures, indépendant du navigateur.
- `packages/game-data` : définitions des dominos et, plus tard, des variantes et bonus ; dépend de `game-core`, pas l'inverse.
- `apps/web` : React + Vite, rendu 2D en HTML/CSS/SVG pour commencer ; pas de moteur 2D ni de Zustand requis à ce stade.
- Vitest pour les tests ; états de partie reproductibles via une seed lorsque le moteur de partie sera introduit.
- Backend, persistance et éventuel entraînement neuronal : différés jusqu'à justification fonctionnelle.

## Lots et avancement

| Lot | État | Livrable principal | Référence |
| --- | --- | --- | --- |
| 0 — Bootstrap | ✅ Terminé | Monorepo npm, React/Vite, scripts, ESLint | PR [#1](https://github.com/louis-stintzy/kingdomino-ai/pull/1) |
| 1A — Modèles et catalogue | ✅ Terminé | Terrains, dominos, 60 définitions et tests | PR [#2](https://github.com/louis-stintzy/kingdomino-ai/pull/2) |
| 1B — Modèle du royaume | ✅ Terminé | Château à (0,0), cases relatives, bornes et tests | PR [#3](https://github.com/louis-stintzy/kingdomino-ai/pull/3) |
| 2 — Placement des dominos | ✅ Terminé | Validation, orientations, connexions, énumération des placements légaux, tests | PR [#4](https://github.com/louis-stintzy/kingdomino-ai/pull/4) |
| 3 — Plateau web interactif | ✅ Terminé | Bac à sable React : catalogue réel, placement/rotation, aperçus, coups légaux, viewport 13×13, lecture seule, 41 tests validés lors de la PR | PR [#6](https://github.com/louis-stintzy/kingdomino-ai/pull/6) |
| 4 — Moteur de partie | 🔍 En PR, non fusionné | État de partie à deux joueurs et quatre pions, pioche seedée, draft, transitions immuables, 80 tests annoncés ; documentation API : [GAME_CORE_API.md](GAME_CORE_API.md) | PR [#7](https://github.com/louis-stintzy/kingdomino-ai/pull/7) |
| 4B — Intégration du moteur dans React | ⏭ Prochain après merge du lot 4 | Partie humain / humain sans scores : deux royaumes, rangées courante et suivante, pion actif, sélection, pose et défausse, écran de fin ; conserver le bac à sable | À ouvrir |
| 5 — Scores et résultat final | Prévu | Régions connectées, couronnes, score final, affichage des résultats et du vainqueur |
| 6 — Bonus et variantes | Prévu | Modèle des cartes bonus, tirage de deux cartes, évaluation configurable |
| 7 — Simulateur et IA de référence | Prévu | Parties sans UI, RandomBot, tests de robustesse et reproductibilité |
| 8 — IA heuristique et mode conseil | Prévu | Évaluation des coups, humain vs IA, suggestions pour partie physique |
| 9 — IA avancées et tournois | Prévu | MCTS, niveaux de difficulté, IA vs IA, statistiques et benchmarks |
| 10 — Expérimentation d'apprentissage | Exploratoire | Évolution d'heuristiques, puis étude RL/réseaux neuronaux si pertinent |
| 11 — Backend et fonctionnalités en ligne | Optionnel | Sauvegardes, comptes, statistiques persistées, éventuellement multijoueur réseau |

Les numéros et l'ordre des lots futurs peuvent changer selon les besoins et les mesures réelles. Un lot « terminé » ne signifie pas que toutes les fonctionnalités dépendantes ont été livrées.

## Prochaine action concrète

**Terminer la PR #7 du lot 4** : relire [GAME_CORE_API.md](GAME_CORE_API.md), créée sur la branche `feat/game-flow` avec le code du moteur. Faire vérifier la cohérence de cette documentation par la revue de PR, puis fusionner si tout est correct. Ce lot n'est **pas encore marqué comme terminé** tant que la PR n'est pas fusionnée.

**Lot 4B — Intégration React, après fusion du lot 4** : créer une branche dédiée depuis `main` actualisé et remplacer le mode bac à sable comme vue principale par un mode « Partie locale à deux joueurs » utilisant un `GameState` unique. Prévoir les deux royaumes, une rangée de quatre dominos en cours et la rangée de quatre du prochain tirage lorsqu'elle existe, l'identification du pion actif, les sélections et poses via `getLegalGameActions` et `applyGameAction`, les défausses obligatoires et la fin de partie. Conserver le bac à sable existant comme vue séparée. Ne pas implémenter les scores, bonus ni IA à ce stade.

**Critères de validation du lot 4B :** aucune règle de partie dupliquée dans React, affichage correct des deux royaumes et des deux rangées selon les phases, fonctionnement clavier/souris, présentation responsive sans contenu coupé, progression manuelle jusqu'à `finished`, tests et revue de PR. Les couleurs des pions, icônes et illustrations pourront être affinées ultérieurement.

## Points à préciser plus tard

- Vérification exhaustive du catalogue des dominos et des règles de tirage retenues.
- Modèle de partie : `GameState`, actions et RNG seedé implémentés dans la PR #7 (en attente de fusion) ; historique/replay et séparation de l'information visible par chaque joueur encore à concevoir.
- Catalogue précis des cartes bonus, conditions d'activation et défausses pour Harmony.
- Ergonomie du plateau : clic pour la V1, éventuellement drag-and-drop ensuite ; illustrations et symboles des terrains à retravailler.
- Vue deux royaumes et deux colonnes de quatre dominos (tour actuel et suivant) dans le lot 4B ; sur mobile, affichage adapté au mode conseil IA à terme.
- Château et pions avec repères de couleur des joueurs, lorsque le modèle des joueurs sera présent.
- Choix de structures optimisées pour les simulations IA **après** mesures.
- Cadre d'utilisation des visuels et des noms du jeu si diffusion publique.

## Convention de mise à jour

À chaque PR fusionnée : actualiser la ligne du lot, sa référence GitHub, la prochaine action et, si nécessaire, les décisions qui changent le périmètre. Ne pas marquer une intention comme implémentée. La roadmap représente le **plan validé** ; le code, les tests et les PR restent la preuve de ce qui fonctionne effectivement. Un futur `PROJECT_STATUS.md` pourra distinguer également la date de dernière séance de travail de celle du dernier commit.
