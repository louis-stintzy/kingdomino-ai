import { createKingdom, type Kingdom } from "../kingdom.js";
import {
  getLegalPlacements,
  placeDomino,
  validateDominoPlacement,
} from "../placement.js";
import {
  GAME_DRAW_COUNT,
  GAME_KINGDOM_SIZE,
  validateCatalog,
} from "./game.config.js";
import {
  getDomino,
  orderPawnsByRow,
  revealRow,
  selectedRow,
} from "./game.draft.js";
import { createSeededRandom, shuffle } from "./game.random.js";
import type {
  CreateGameOptions,
  GameAction,
  GamePawn,
  GamePlayer,
  GameState,
  PawnId,
  PlayerId,
  TurnPhase,
} from "./game.types.js";

function getPawn(state: GameState, pawnId: PawnId): GamePawn {
  const pawn = state.pawns.find(({ id }) => id === pawnId);
  if (!pawn) throw new Error(`Unknown pawn: ${pawnId}.`);
  return pawn;
}

function getPlayer(state: GameState, playerId: PlayerId): GamePlayer {
  const player = state.players.find(({ id }) => id === playerId);
  if (!player) throw new Error(`Unknown player: ${playerId}.`);
  return player;
}

function replacePlayerKingdom(
  players: readonly [GamePlayer, GamePlayer],
  playerId: PlayerId,
  kingdom: Kingdom,
): readonly [GamePlayer, GamePlayer] {
  const replace = (player: GamePlayer): GamePlayer =>
    player.id === playerId ? { ...player, kingdom } : player;
  return [replace(players[0]), replace(players[1])];
}

/**
 * Crée une partie V1 à deux joueurs. Le même flux pseudo-aléatoire mélange
 * d'abord les quatre pions, puis les 60 dominos : cet ordre fait partie de la
 * compatibilité déterministe du moteur.
 */
export function createGame(options: CreateGameOptions): GameState {
  validateCatalog(options.catalog);
  const [firstPlayerId, secondPlayerId] = options.playerIds;
  if (!firstPlayerId || !secondPlayerId || firstPlayerId === secondPlayerId) {
    throw new Error("The game requires two distinct non-empty player ids.");
  }

  const pawns: [GamePawn, GamePawn, GamePawn, GamePawn] = [
    { id: `${firstPlayerId}:pawn-1`, playerId: firstPlayerId },
    { id: `${firstPlayerId}:pawn-2`, playerId: firstPlayerId },
    { id: `${secondPlayerId}:pawn-1`, playerId: secondPlayerId },
    { id: `${secondPlayerId}:pawn-2`, playerId: secondPlayerId },
  ];
  const players: [GamePlayer, GamePlayer] = [
    {
      id: firstPlayerId,
      kingdom: createKingdom(),
      pawnIds: [pawns[0].id, pawns[1].id],
    },
    {
      id: secondPlayerId,
      kingdom: createKingdom(),
      pawnIds: [pawns[2].id, pawns[3].id],
    },
  ];
  const seed = String(options.seed);
  const random = createSeededRandom(seed);
  const initialPawnOrder = shuffle(
    pawns.map(({ id }) => id),
    random,
  );
  const drawOrder = shuffle(
    options.catalog.map(({ id }) => id),
    random,
  );
  const firstRow = revealRow(options.catalog, drawOrder, 0);

  return {
    seed,
    catalog: options.catalog,
    drawOrder,
    drawCursor: firstRow.drawCursor,
    players,
    pawns,
    discardedDominos: [firstRow.discarded],
    phase: {
      kind: "initial-draft",
      round: 0,
      turnOrder: initialPawnOrder,
      activePawnIndex: 0,
      row: firstRow.row,
    },
  };
}

/** Retourne le pion autorisé à agir, ou undefined lorsque la partie est finie. */
export function getCurrentPawn(state: GameState): GamePawn | undefined {
  if (state.phase.kind === "finished") return undefined;
  return getPawn(
    state,
    state.phase.turnOrder[state.phase.activePawnIndex],
  );
}

function currentDomino(state: GameState, pawnId: PawnId) {
  if (state.phase.kind !== "turn") {
    throw new Error("No domino can be played during the initial draft.");
  }
  const selected = state.phase.currentRow.find(
    ({ selectedByPawnId, resolved }) =>
      selectedByPawnId === pawnId && !resolved,
  );
  if (!selected) throw new Error(`Pawn ${pawnId} has no current domino.`);
  return getDomino(state, selected.dominoId);
}

function resolveCurrentDomino(state: GameState, pawnId: PawnId): GameState {
  if (state.phase.kind !== "turn") {
    throw new Error("No current domino can be resolved outside a turn.");
  }
  return {
    ...state,
    phase: {
      ...state.phase,
      currentRow: state.phase.currentRow.map((selection) =>
        selection.selectedByPawnId === pawnId
          ? { ...selection, resolved: true }
          : selection,
      ),
    },
  };
}

/**
 * Énumère les actions du pion actif. Les règles de pose restent déléguées au
 * moteur de placement ; une défausse n'est proposée que si aucune pose légale
 * n'existe dans le royaume du propriétaire.
 */
export function getLegalGameActions(state: GameState): readonly GameAction[] {
  const pawn = getCurrentPawn(state);
  if (!pawn || state.phase.kind === "finished") return [];

  if (state.phase.kind === "initial-draft") {
    return state.phase.row
      .filter(({ selectedByPawnId }) => selectedByPawnId === undefined)
      .map(({ dominoId }) => ({
        type: "select-domino" as const,
        pawnId: pawn.id,
        dominoId,
      }));
  }

  if (state.phase.step === "select") {
    if (!state.phase.nextRow) return [];
    return state.phase.nextRow
      .filter(({ selectedByPawnId }) => selectedByPawnId === undefined)
      .map(({ dominoId }) => ({
        type: "select-domino" as const,
        pawnId: pawn.id,
        dominoId,
      }));
  }

  const domino = currentDomino(state, pawn.id);
  const player = getPlayer(state, pawn.playerId);
  const placements = getLegalPlacements(
    player.kingdom,
    domino,
    GAME_KINGDOM_SIZE,
  );
  if (placements.length === 0) {
    return [{ type: "discard-domino", pawnId: pawn.id }];
  }
  return placements.map((placement) => ({
    type: "place-domino" as const,
    pawnId: pawn.id,
    placement,
  }));
}

/**
 * Affecte un domino de la première rangée au pion actif. Après le quatrième
 * choix, la rangée devient la première rangée courante et le second tirage est
 * révélé avant la première pose.
 */
function applyInitialSelection(
  state: GameState,
  action: Extract<GameAction, { type: "select-domino" }>,
): GameState {
  if (state.phase.kind !== "initial-draft") {
    throw new Error("Initial selection is no longer active.");
  }
  const slot = state.phase.row.find(
    ({ dominoId }) => dominoId === action.dominoId,
  );
  if (!slot) throw new Error("The selected domino is not in the current row.");
  if (slot.selectedByPawnId) throw new Error("This domino is already selected.");

  const row = state.phase.row.map((candidate) =>
    candidate.dominoId === action.dominoId
      ? { ...candidate, selectedByPawnId: action.pawnId }
      : candidate,
  );
  const nextIndex = state.phase.activePawnIndex + 1;
  if (nextIndex < state.phase.turnOrder.length) {
    return {
      ...state,
      phase: { ...state.phase, row, activePawnIndex: nextIndex },
    };
  }

  const currentRow = selectedRow(row);
  const nextRow = revealRow(state.catalog, state.drawOrder, state.drawCursor);
  return {
    ...state,
    drawCursor: nextRow.drawCursor,
    discardedDominos: [...state.discardedDominos, nextRow.discarded],
    phase: {
      kind: "turn",
      round: 1,
      step: "place",
      turnOrder: orderPawnsByRow(state, currentRow),
      activePawnIndex: 0,
      currentRow,
      nextRow: nextRow.row,
    },
  };
}

/**
 * Après une pose ou une défausse, le pion choisit normalement son prochain
 * domino. La manche 12 est l'exception : aucun choix ne suit la résolution et
 * la quatrième action mène directement à l'état final.
 */
function advanceAfterDominoResolution(state: GameState): GameState {
  if (state.phase.kind !== "turn" || state.phase.step !== "place") {
    throw new Error("Cannot advance outside a placement step.");
  }
  const nextIndex = state.phase.activePawnIndex + 1;
  if (state.phase.round === GAME_DRAW_COUNT) {
    if (nextIndex === state.phase.turnOrder.length) {
      return { ...state, phase: { kind: "finished", round: 12 } };
    }
    return {
      ...state,
      phase: { ...state.phase, activePawnIndex: nextIndex },
    };
  }
  return { ...state, phase: { ...state.phase, step: "select" } };
}

/** Pose le domino du pion actif dans le royaume de son propriétaire. */
function applyPlacement(
  state: GameState,
  action: Extract<GameAction, { type: "place-domino" }>,
): GameState {
  if (state.phase.kind !== "turn" || state.phase.step !== "place") {
    throw new Error("A domino can only be placed during a placement step.");
  }
  const pawn = getPawn(state, action.pawnId);
  const player = getPlayer(state, pawn.playerId);
  const domino = currentDomino(state, pawn.id);
  const validation = validateDominoPlacement(
    player.kingdom,
    domino,
    action.placement,
    GAME_KINGDOM_SIZE,
  );
  if (!validation.valid) {
    throw new Error(`Illegal game placement: ${validation.reason}.`);
  }
  const kingdom = placeDomino(
    player.kingdom,
    domino,
    action.placement,
    GAME_KINGDOM_SIZE,
  );
  return advanceAfterDominoResolution(
    resolveCurrentDomino(
      {
        ...state,
        players: replacePlayerKingdom(state.players, player.id, kingdom),
      },
      pawn.id,
    ),
  );
}

/**
 * Défausse le domino du pion actif uniquement lorsque le moteur de placement
 * confirme qu'il n'existe aucun coup légal.
 */
function applyDiscard(
  state: GameState,
  action: Extract<GameAction, { type: "discard-domino" }>,
): GameState {
  if (state.phase.kind !== "turn" || state.phase.step !== "place") {
    throw new Error("A domino can only be discarded during a placement step.");
  }
  const pawn = getPawn(state, action.pawnId);
  const player = getPlayer(state, pawn.playerId);
  const domino = currentDomino(state, pawn.id);
  if (
    getLegalPlacements(player.kingdom, domino, GAME_KINGDOM_SIZE).length > 0
  ) {
    throw new Error(
      "A domino cannot be discarded while a legal placement exists.",
    );
  }
  return advanceAfterDominoResolution(
    resolveCurrentDomino(
      {
        ...state,
        discardedDominos: [
          ...state.discardedDominos,
          {
            dominoId: domino.id,
            reason: "unplaceable",
            pawnId: pawn.id,
            round: state.phase.round,
          },
        ],
      },
      pawn.id,
    ),
  );
}

/**
 * Termine le choix du pion actif. Au quatrième choix, la rangée suivante
 * devient courante et fixe l'ordre de la nouvelle manche. Entre les manches 1
 * et 11, une nouvelle rangée est révélée ; après le choix du douzième tirage,
 * aucun treizième tirage n'est tenté.
 */
function applyTurnSelection(
  state: GameState,
  action: Extract<GameAction, { type: "select-domino" }>,
): GameState {
  if (
    state.phase.kind !== "turn" ||
    state.phase.step !== "select" ||
    !state.phase.nextRow
  ) {
    throw new Error("No next-row selection is expected now.");
  }
  const slot = state.phase.nextRow.find(
    ({ dominoId }) => dominoId === action.dominoId,
  );
  if (!slot) throw new Error("The selected domino is not in the next row.");
  if (slot.selectedByPawnId) throw new Error("This domino is already selected.");

  const nextRow = state.phase.nextRow.map((candidate) =>
    candidate.dominoId === action.dominoId
      ? { ...candidate, selectedByPawnId: action.pawnId }
      : candidate,
  );
  const nextIndex = state.phase.activePawnIndex + 1;
  if (nextIndex < state.phase.turnOrder.length) {
    return {
      ...state,
      phase: {
        ...state.phase,
        step: "place",
        activePawnIndex: nextIndex,
        nextRow,
      },
    };
  }

  const currentRow = selectedRow(nextRow);
  const round = state.phase.round + 1;
  const basePhase: TurnPhase = {
    kind: "turn",
    round,
    step: "place",
    turnOrder: orderPawnsByRow(state, currentRow),
    activePawnIndex: 0,
    currentRow,
  };
  if (round === GAME_DRAW_COUNT) return { ...state, phase: basePhase };

  const revealed = revealRow(state.catalog, state.drawOrder, state.drawCursor);
  return {
    ...state,
    drawCursor: revealed.drawCursor,
    discardedDominos: [...state.discardedDominos, revealed.discarded],
    phase: { ...basePhase, nextRow: revealed.row },
  };
}

/**
 * Applique une action en vérifiant le pion actif et l'étape de la machine à
 * états. Toutes les branches retournent un nouvel état et refusent de poursuivre
 * une partie terminée.
 */
export function applyGameAction(
  state: GameState,
  action: GameAction,
): GameState {
  if (state.phase.kind === "finished") {
    throw new Error("The game is already finished.");
  }
  const currentPawn = getCurrentPawn(state);
  if (!currentPawn || action.pawnId !== currentPawn.id) {
    throw new Error("Only the current pawn may act.");
  }

  if (action.type === "select-domino") {
    return state.phase.kind === "initial-draft"
      ? applyInitialSelection(state, action)
      : applyTurnSelection(state, action);
  }
  if (action.type === "place-domino") return applyPlacement(state, action);
  return applyDiscard(state, action);
}

/** Indique si les quatre dominos du douzième tirage ont été résolus. */
export function isGameFinished(state: GameState): boolean {
  return state.phase.kind === "finished";
}
