import type { DominoDefinition } from "../domino.js";
import { DOMINOS_PER_DRAW } from "./game.config.js";
import type {
  DiscardedDomino,
  DraftSlot,
  GameState,
  PawnId,
  SelectedDomino,
} from "./game.types.js";

export interface RevealedRow {
  readonly row: readonly DraftSlot[];
  readonly drawCursor: number;
  readonly discarded: DiscardedDomino;
}

export function getDomino(
  state: GameState,
  dominoId: string,
): DominoDefinition {
  const domino = state.catalog.find(({ id }) => id === dominoId);
  if (!domino) throw new Error(`Unknown domino: ${dominoId}.`);
  return domino;
}

/**
 * Prépare une rangée selon la variante à deux joueurs : cinq dominos sont
 * consommés dans l'ordre de pioche, triés par draftOrder, puis le troisième est
 * définitivement défaussé. Les quatre autres restent dans cet ordre.
 */
export function revealRow(
  catalog: readonly DominoDefinition[],
  drawOrder: readonly string[],
  drawCursor: number,
): RevealedRow {
  const drawNumber = drawCursor / DOMINOS_PER_DRAW + 1;
  const drawnIds = drawOrder.slice(drawCursor, drawCursor + DOMINOS_PER_DRAW);
  if (drawnIds.length !== DOMINOS_PER_DRAW || !Number.isInteger(drawNumber)) {
    throw new Error("No complete draw remains in the deck.");
  }

  const drawn = drawnIds
    .map((id) => {
      const domino = catalog.find((candidate) => candidate.id === id);
      if (!domino) throw new Error(`Unknown domino in draw order: ${id}.`);
      return domino;
    })
    .sort((left, right) => left.draftOrder - right.draftOrder);
  const discarded = drawn[2];

  return {
    row: drawn
      .filter((_, index) => index !== 2)
      .map(({ id }) => ({ dominoId: id })),
    drawCursor: drawCursor + DOMINOS_PER_DRAW,
    discarded: {
      dominoId: discarded.id,
      reason: "draw",
      drawNumber,
    },
  };
}

/**
 * Transforme une rangée entièrement choisie en affectations de manche. Un
 * domino vient d'être sélectionné : il ne devient `resolved` qu'après sa pose
 * ou sa défausse.
 */
export function selectedRow(
  row: readonly DraftSlot[],
): readonly SelectedDomino[] {
  return row.map((slot) => {
    if (!slot.selectedByPawnId) {
      throw new Error("Cannot promote a row before all dominos are selected.");
    }
    return {
      dominoId: slot.dominoId,
      selectedByPawnId: slot.selectedByPawnId,
      resolved: false,
    };
  });
}

/** L'ordre d'une manche suit les draftOrder des quatre choix précédents. */
export function orderPawnsByRow(
  state: GameState,
  row: readonly SelectedDomino[],
): readonly PawnId[] {
  return [...row]
    .sort(
      (left, right) =>
        getDomino(state, left.dominoId).draftOrder -
        getDomino(state, right.dominoId).draftOrder,
    )
    .map(({ selectedByPawnId }) => selectedByPawnId);
}
