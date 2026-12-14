import type { DominoDefinition } from "../domino.js";
import { TERRAINS } from "../terrain.js";

export const GAME_KINGDOM_SIZE = 7;
export const GAME_DRAW_COUNT = 12;
export const DOMINOS_PER_DRAW = 5;

/**
 * Protège les invariants de la variante V1 à la frontière du moteur. Le
 * catalogue reste injecté par game-data, mais une donnée JavaScript mal formée
 * ne doit pas produire une partie partiellement initialisée.
 */
export function validateCatalog(
  catalog: readonly DominoDefinition[],
): void {
  if (catalog.length !== GAME_DRAW_COUNT * DOMINOS_PER_DRAW) {
    throw new Error("The V1 catalog must contain exactly 60 dominos.");
  }

  for (const domino of catalog) {
    if (typeof domino.id !== "string" || domino.id.trim().length === 0) {
      throw new Error("Every domino id must be a non-empty string.");
    }
    if (!Number.isInteger(domino.draftOrder)) {
      throw new Error("Every domino draft order must be a finite integer.");
    }
    if (domino.draftOrder < 1 || domino.draftOrder > 60) {
      throw new Error("Every domino draft order must be between 1 and 60.");
    }
    if (!Array.isArray(domino.tiles) || domino.tiles.length !== 2) {
      throw new Error("Every domino must contain exactly two tiles.");
    }
    for (const tile of domino.tiles) {
      if (!TERRAINS.includes(tile.terrain)) {
        throw new Error(`Unknown terrain in domino ${domino.id}.`);
      }
      if (!Number.isInteger(tile.crowns) || tile.crowns < 0) {
        throw new Error(
          `Crowns in domino ${domino.id} must be non-negative finite integers.`,
        );
      }
    }
  }

  if (new Set(catalog.map(({ id }) => id)).size !== catalog.length) {
    throw new Error("Every domino id must be unique.");
  }
  if (
    new Set(catalog.map(({ draftOrder }) => draftOrder)).size !== catalog.length
  ) {
    throw new Error("Every domino draft order must be unique.");
  }
}
