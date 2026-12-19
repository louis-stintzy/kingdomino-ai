export {
  GAME_KINGDOM_SIZE,
  GAME_DRAW_COUNT,
  DOMINOS_PER_DRAW,
} from "./game.config.js";

export {
  createGame,
  getCurrentPawn,
  getLegalGameActions,
  applyGameAction,
  isGameFinished,
} from "./game.transitions.js";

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
} from "./game.types.js";
