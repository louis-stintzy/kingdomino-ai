export { TERRAINS } from "./domain/terrain.js";

export type { Terrain, TileDefinition } from "./domain/terrain.js";

export type { DominoDefinition, DominoExpansion } from "./domain/domino.js";

export { CASTLE_POSITION } from "./domain/position.js";

export type { Position } from "./domain/position.js";

export {
  createKingdom,
  getCellAt,
  isOccupied,
  getKingdomBounds,
} from "./domain/kingdom.js";

export type {
  Kingdom,
  KingdomCell,
  PlacedCell,
  KingdomBounds,
} from "./domain/kingdom.js";

export {
  DIRECTIONS,
  getDominoPositions,
  validateDominoPlacement,
  placeDomino,
  getLegalPlacements,
} from "./domain/placement.js";

export {
  GAME_KINGDOM_SIZE,
  GAME_DRAW_COUNT,
  DOMINOS_PER_DRAW,
  createGame,
  getCurrentPawn,
  getLegalGameActions,
  applyGameAction,
  isGameFinished,
} from "./domain/game/game.js";

export type {
  PlayerId,
  PawnId,
  GamePlayer,
  GamePawn,
  DraftSlot,
  SelectedDomino,
  DiscardedDomino,
  InitialDraftPhase,
  TurnPhase,
  FinishedPhase,
  GamePhase,
  GameState,
  CreateGameOptions,
  GameAction,
} from "./domain/game/game.js";

export type {
  Direction,
  DominoPlacement,
  PlacementErrorCode,
  PlacementValidation,
} from "./domain/placement.js";
