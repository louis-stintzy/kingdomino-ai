# API de `@kingdomino/game-core`

> Documentation de référence du moteur actuel, fondée sur les exports de `packages/game-core/src/index.ts` (Lot 4, PR #7). Mise à jour : 2026-12-15. Elle décrit le code présent sur `feat/game-flow` ; tant que la PR n'est pas fusionnée, la documentation de la partie complète n'est pas encore présente dans `main`.

## 1. Rôle et limites

`game-core` contient **les modèles et règles**, sans dépendre de React, du navigateur ni de `game-data`.

- `game-data` fournit les définitions de dominos ; il dépend de `game-core`, jamais l'inverse.
- `apps/web` affiche les royaumes et relaie les actions ; **il ne doit pas recoder la légalité d'un placement ni les transitions**.
- `game-core` ne calcule pas encore les scores, les cartes bonus ou les décisions d'une IA.
- La V1 modélisée ici : **2 joueurs, 2 pions chacun, royaumes 7×7, 60 dominos, 12 tirages de 5 dont le troisième (après tri) est retiré**.

Le point d'entrée public est :

```ts
import { createGame, applyGameAction } from '@kingdomino/game-core';
```

La source de vérité pour la liste exacte des exports reste [`src/index.ts`](../packages/game-core/src/index.ts). Les fichiers sous `src/domain/game/` détaillent l'implémentation.

## 2. Vue d'ensemble de l'API

| Domaine | Fonctions / constantes publiques | Types publics |
| --- | --- | --- |
| Terrains | `TERRAINS` | `Terrain`, `TileDefinition` |
| Dominos | — | `DominoDefinition`, `DominoExpansion` |
| Coordonnées | `CASTLE_POSITION` | `Position` |
| Royaume | `createKingdom`, `getCellAt`, `isOccupied`, `getKingdomBounds` | `Kingdom`, `KingdomCell`, `PlacedCell`, `KingdomBounds` |
| Placement | `DIRECTIONS`, `getDominoPositions`, `validateDominoPlacement`, `placeDomino`, `getLegalPlacements` | `Direction`, `DominoPlacement`, `PlacementValidation`, `PlacementErrorCode` |
| Partie | `GAME_KINGDOM_SIZE`, `GAME_DRAW_COUNT`, `DOMINOS_PER_DRAW`, `createGame`, `getCurrentPawn`, `getLegalGameActions`, `applyGameAction`, `isGameFinished` | `PlayerId`, `PawnId`, `GamePlayer`, `GamePawn`, `DraftSlot`, `SelectedDomino`, `DiscardedDomino`, `InitialDraftPhase`, `TurnPhase`, `FinishedPhase`, `GamePhase`, `GameState`, `CreateGameOptions`, `GameAction` |

Les déclarations `export type` servent **au compilateur TypeScript**, pas à l'exécution JavaScript. Les constantes et fonctions sont utilisables à l'exécution. `readonly` est une garantie de typage ; ce n'est pas un gel profond à l'exécution.

## 3. Modèles élémentaires

### Terrain et domino

```ts
type Terrain = 'wheat' | 'forest' | 'lake' | 'grass' | 'swamp' | 'mine';

interface TileDefinition {
  readonly terrain: Terrain;
  readonly crowns: number;
}

interface DominoDefinition {
  readonly id: string;
  readonly draftOrder: number;
  readonly expansion: 'base' | 'age-of-giants';
  readonly tiles: readonly [TileDefinition, TileDefinition];
}
```

- `id` est un identifiant stable (par exemple `'A'` ou `'42'`).
- `draftOrder` est un **nombre utilisé pour trier les tirages** ; il n'est pas nécessairement égal à `id`.
- `tiles` est un **tuple de exactement deux cases** : la case 0 est posée sur l'ancrage, la case 1 dans la direction du domino.
- `TERRAINS` est la liste des six valeurs autorisées à l'exécution.

### Coordonnées et royaume

```ts
interface Position {
  readonly x: number;
  readonly y: number;
}

interface Kingdom {
  readonly castle: Position;
  readonly cells: readonly PlacedCell[];
}

interface PlacedCell {
  readonly position: Position;
  readonly cell: KingdomCell;
}

interface KingdomCell extends TileDefinition {
  readonly dominoId: string;
}
```

Le château est créé en `(0, 0)`. Les coordonnées négatives sont normales. Le royaume n'est **pas** un tableau fixe 7×7 : il stocke les seules cases de terrain posées ; le château est distinct.

| Fonction | Contrat |
| --- | --- |
| `createKingdom(): Kingdom` | Nouveau royaume vide, château à l'origine |
| `getCellAt(kingdom, position)` | Renvoie une `PlacedCell` ou `undefined` ; **n'inclut pas le château** |
| `isOccupied(kingdom, position)` | Renvoie `true` pour une case de terrain **ou le château** |
| `getKingdomBounds(kingdom)` | Renvoie `minX/maxX/minY/maxY/width/height` en incluant le château |

`width = maxX - minX + 1` et `height = maxY - minY + 1`. Le moteur de placement vérifie que chaque dimension ne dépasse pas `GAME_KINGDOM_SIZE`, indépendamment de la grille graphique affichée.

## 4. Placement d'un domino

```ts
type Direction = 'north' | 'east' | 'south' | 'west';

interface DominoPlacement {
  readonly anchor: Position;
  readonly direction: Direction;
}
```

Un placement se décrit par **l'ancre de la première case** et la **direction de la seconde**. `DIRECTIONS` contient les quatre directions dans l'ordre nord, est, sud, ouest.

| Fonction | Contrat |
| --- | --- |
| `getDominoPositions(placement)` | Calcule les deux positions, dans l'ordre des deux cases du domino ; lève une erreur pour une ancre non entière ou une direction invalide |
| `validateDominoPlacement(kingdom, domino, placement, kingdomSize)` | Renvoie `{ valid: true }` ou `{ valid: false, reason }` |
| `placeDomino(kingdom, domino, placement, kingdomSize)` | Valide puis renvoie un **nouveau** `Kingdom` ; lève une erreur si le placement est illégal |
| `getLegalPlacements(kingdom, domino, kingdomSize)` | Énumère tous les placements légaux, dans un ordre déterministe ; peut renvoyer `[]` |

`PlacementErrorCode` peut valoir : `INVALID_KINGDOM_SIZE`, `INVALID_POSITION`, `INVALID_DIRECTION`, `OCCUPIED`, `OUT_OF_BOUNDS`, `NO_CONNECTION`.

Règles : aucune superposition avec le château ou des cases existantes ; rectangle englobant au maximum `kingdomSize × kingdomSize` ; au moins une moitié du domino doit toucher **orthogonalement** le château ou une case existante de **même terrain**. Un contact valide suffit. Les diagonales ne comptent pas.

Exemple :

```ts
import {
  createKingdom,
  validateDominoPlacement,
  placeDomino,
  type DominoDefinition,
  type DominoPlacement,
} from '@kingdomino/game-core';

const kingdom = createKingdom();
const domino: DominoDefinition = {
  id: 'demo',
  draftOrder: 1,
  expansion: 'base',
  tiles: [
    { terrain: 'forest', crowns: 0 },
    { terrain: 'lake', crowns: 1 },
  ],
};
const placement: DominoPlacement = {
  anchor: { x: 1, y: 0 },
  direction: 'east',
};

const validation = validateDominoPlacement(kingdom, domino, placement, 7);
if (validation.valid) {
  const nextKingdom = placeDomino(kingdom, domino, placement, 7);
  // kingdom est inchangé ; nextKingdom contient les deux nouvelles cases.
}
```

## 5. Modèle de partie

`GameState` est un **instantané complet** : il contient la seed, le catalogue, les 60 identifiants mélangés (`drawOrder`), le curseur (`drawCursor`), les deux joueurs et leurs royaumes, les quatre pions, les défausses et la phase courante.

### Joueurs et pions

```ts
type PlayerId = string;
type PawnId = string;

interface GamePlayer {
  readonly id: PlayerId;
  readonly kingdom: Kingdom;
  readonly pawnIds: readonly [PawnId, PawnId];
}

interface GamePawn {
  readonly id: PawnId;
  readonly playerId: PlayerId;
}
```

Un joueur possède deux pions distincts. **L'ordre de jeu concerne les pions**, pas directement les joueurs. `createGame` fabrique des IDs de pion comme `alice:pawn-1` et `alice:pawn-2`.

### Rangées et défausses

- `DraftSlot = { dominoId, selectedByPawnId? }` : domino disponible ou déjà choisi dans une rangée de sélection.
- `SelectedDomino = { dominoId, selectedByPawnId, resolved }` : domino attribué à un pion dans la rangée courante. `resolved` passe à `true` **après** pose ou défausse.
- `DiscardedDomino` est une union discriminée :
  - `reason: 'draw'` avec `drawNumber` : troisième domino retiré au tirage ;
  - `reason: 'unplaceable'` avec `pawnId` et `round` : pose impossible.

Le catalogue, l'ordre de pioche et le curseur sont conservés dans l'état ; on ne retire pas physiquement les dominos de `drawOrder`.

### Phases discriminées

```ts
type GamePhase =
  | InitialDraftPhase // kind: 'initial-draft', round: 0
  | TurnPhase         // kind: 'turn', step: 'place' | 'select'
  | FinishedPhase;    // kind: 'finished', round: 12
```

En phase `turn`, `currentRow` contient les quatre dominos en cours, `nextRow?` la prochaine rangée, `turnOrder` les IDs des quatre pions dans l'ordre de jeu et `activePawnIndex` désigne celui qui agit. `nextRow` est **absente en manche 12**.

Ce sont les discriminants `kind` et `step` qui définissent les actions autorisées ; ils sont préférables à des booléens indépendants.

### Actions

```ts
type GameAction =
  | { type: 'select-domino'; pawnId: PawnId; dominoId: string }
  | { type: 'place-domino'; pawnId: PawnId; placement: DominoPlacement }
  | { type: 'discard-domino'; pawnId: PawnId };
```

**Important :** on n'indique pas le `dominoId` dans une action de pose : le moteur retrouve le domino déjà attribué au pion actif dans `currentRow`.

## 6. API de partie et cycle d'utilisation

| Fonction | Contrat |
| --- | --- |
| `createGame({ catalog, playerIds, seed })` | Vérifie la V1, crée deux royaumes, mélange les pions puis la pioche, révèle la première rangée et renvoie un `GameState` en `initial-draft` |
| `getCurrentPawn(state)` | Pion actif, ou `undefined` si la partie est terminée |
| `getLegalGameActions(state)` | Liste exhaustive des actions légales **pour le pion actif** ; `[]` en fin de partie |
| `applyGameAction(state, action)` | Vérifie le pion et la phase ; renvoie un **nouvel état** ou lève une erreur |
| `isGameFinished(state)` | `true` si `phase.kind === 'finished'` |

Exemple minimal : l'agent choisit la première action légale à chaque étape ; ce n'est **pas** une stratégie de jeu pertinente.

```ts
import {
  applyGameAction,
  createGame,
  getLegalGameActions,
  isGameFinished,
} from '@kingdomino/game-core';
import { DOMINOS } from '@kingdomino/game-data';

let state = createGame({
  catalog: DOMINOS,
  playerIds: ['alice', 'bob'],
  seed: 'partie-42',
});

while (!isGameFinished(state)) {
  const actions = getLegalGameActions(state);
  if (actions.length === 0) throw new Error('Partie bloquée');
  state = applyGameAction(state, actions[0]);
}
// state.phase.kind === 'finished'
```

Cycle V1 :

1. **Draft initial, manche 0** : pions mélangés ; chacun choisit un des quatre dominos du premier tirage (5 triés, troisième retiré).
2. **Manches 1 à 11** : pour chaque pion, poser ou défausser le domino sélectionné, **puis** choisir un domino libre de la rangée suivante.
3. **Manche 12** : les quatre pions posent ou défaussent leur dernier domino, **sans sélectionner**.
4. **Fin** : `finished` après 96 actions au total (4 sélections initiales + 11 × 4 × 2 actions + 4 résolutions finales). 48 dominos sont attribués, les 12 dominos médians sont retirés des tirages ; parmi les 48, certains peuvent être défaussés faute de place.

Une action `discard-domino` n'est légale que si `getLegalPlacements()` ne trouve aucun emplacement. Une action interdite lève une erreur : l'appelant doit éviter de la proposer ou la traiter.

La pioche est reproductible pour une même seed et le même catalogue grâce au hachage FNV-1a, à Mulberry32 et au mélange Fisher-Yates ; **l'ordre des appels au générateur compte**. Les transitions ultérieures ne consomment pas de nombres aléatoires.

## 7. Intégrer le moteur dans React (Lot 4B)

Le prochain frontend doit conserver **un `GameState` autoritaire**, et dériver le reste pour l'affichage :

```tsx
const [game, setGame] = useState(() =>
  createGame({
    catalog: DOMINOS,
    playerIds: ['player-1', 'player-2'],
    seed: 'demo',
  }),
);

function dispatch(action: GameAction) {
  setGame((previous) => applyGameAction(previous, action));
}
```

- Le rendu des deux royaumes lit `game.players[0].kingdom` et `game.players[1].kingdom`.
- Le pion actif vient de `getCurrentPawn(game)` ; les actions possibles de `getLegalGameActions(game)`.
- Une sélection utilise `select-domino` ; une pose utilise `place-domino` ; une défausse forcée utilise `discard-domino`.
- Le viewport et l'orientation restent des **états d'interface**, non des règles métier.
- Réutiliser `KingdomBoard` en mode interactif pour le joueur actif et `interactive={false}` pour l'autre ; l'UI ne doit jamais dupliquer les calculs de légalité.
- Attention : `GameState` contient l'ordre de pioche complet ; **ne pas exposer les futurs tirages à l'utilisateur ou à une IA n'ayant pas accès à ces informations**. La gestion de vues publiques/privées sera un sujet distinct.

## 8. Structure interne et tests

| Fichier | Responsabilité |
| --- | --- |
| `domain/game/game.types.ts` | Types des joueurs, pions, rangées, phases et actions |
| `domain/game/game.config.ts` | Constantes et `validateCatalog` (interne à l'API du package) |
| `domain/game/game.random.ts` | FNV-1a, Mulberry32, Fisher-Yates |
| `domain/game/game.draft.ts` | Tirage, tri, retrait du milieu, affectation, ordre des pions |
| `domain/game/game.transitions.ts` | Création et transitions pures de la partie |
| `domain/game/game.ts` | Façade de réexport interne |
| `domain/kingdom.ts` | Modèle et lecture d'un royaume |
| `domain/placement.ts` | Validation et pose des dominos |

Les tests se trouvent dans `game-core` (modèles, règles, séquences aléatoires et transitions) et dans `game-data/src/game.integration.test.ts` (parties avec les 60 vrais dominos).

Commandes depuis la racine :

```bash
npm run typecheck
npm run test
npm run build
npm run lint
```

## 9. Limites actuelles et maintien de la documentation

- Pas encore de score, de bonus, de stratégie IA ni de partie React complète.
- Le moteur suppose des `GameState` issus de `createGame` : aucun validateur général d'état arbitraire n'est exposé.
- `readonly` ne protège pas contre une mutation JavaScript externe des références.
- Les algorithmes d'aléatoire et les règles de draft font partie des conventions de reproductibilité.
- Ce fichier documente l'API **actuelle**, pas une promesse de compatibilité publique publiée sur npm.

**À chaque changement d'API**, mettre à jour ce document dans la même PR que le code et ses tests. La liste effective des exports dans `src/index.ts` et les tests restent prioritaires en cas de divergence.
