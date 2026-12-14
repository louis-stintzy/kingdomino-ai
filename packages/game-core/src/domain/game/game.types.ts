import type { DominoDefinition } from "../domino.js";
import type { Kingdom } from "../kingdom.js";
import type { DominoPlacement } from "../placement.js";

export type PlayerId = string;
export type PawnId = string;

export interface GamePlayer {
  readonly id: PlayerId;
  readonly kingdom: Kingdom;
  readonly pawnIds: readonly [PawnId, PawnId];
}

export interface GamePawn {
  readonly id: PawnId;
  readonly playerId: PlayerId;
}

export interface DraftSlot {
  readonly dominoId: string;
  readonly selectedByPawnId?: PawnId;
}

/**
 * Un domino sélectionné reste dans la rangée courante pendant toute la manche.
 * `resolved` distingue celui que le pion détient encore de celui qui a déjà été
 * posé ou défaussé, sans maintenir une seconde table d'affectation concurrente.
 */
export interface SelectedDomino {
  readonly dominoId: string;
  readonly selectedByPawnId: PawnId;
  readonly resolved: boolean;
}

export type DiscardedDomino =
  | {
      readonly dominoId: string;
      readonly reason: "draw";
      readonly drawNumber: number;
    }
  | {
      readonly dominoId: string;
      readonly reason: "unplaceable";
      readonly pawnId: PawnId;
      readonly round: number;
    };

export interface InitialDraftPhase {
  readonly kind: "initial-draft";
  readonly round: 0;
  readonly turnOrder: readonly PawnId[];
  readonly activePawnIndex: number;
  readonly row: readonly DraftSlot[];
}

export interface TurnPhase {
  readonly kind: "turn";
  readonly round: number;
  readonly step: "place" | "select";
  readonly turnOrder: readonly PawnId[];
  readonly activePawnIndex: number;
  readonly currentRow: readonly SelectedDomino[];
  readonly nextRow?: readonly DraftSlot[];
}

export interface FinishedPhase {
  readonly kind: "finished";
  readonly round: 12;
}

export type GamePhase = InitialDraftPhase | TurnPhase | FinishedPhase;

export interface GameState {
  readonly seed: string;
  readonly catalog: readonly DominoDefinition[];
  readonly drawOrder: readonly string[];
  readonly drawCursor: number;
  readonly players: readonly [GamePlayer, GamePlayer];
  readonly pawns: readonly [GamePawn, GamePawn, GamePawn, GamePawn];
  readonly discardedDominos: readonly DiscardedDomino[];
  readonly phase: GamePhase;
}

export interface CreateGameOptions {
  readonly catalog: readonly DominoDefinition[];
  readonly playerIds: readonly [PlayerId, PlayerId];
  readonly seed: string | number;
}

export type GameAction =
  | {
      readonly type: "select-domino";
      readonly pawnId: PawnId;
      readonly dominoId: string;
    }
  | {
      readonly type: "place-domino";
      readonly pawnId: PawnId;
      readonly placement: DominoPlacement;
    }
  | {
      readonly type: "discard-domino";
      readonly pawnId: PawnId;
    };
