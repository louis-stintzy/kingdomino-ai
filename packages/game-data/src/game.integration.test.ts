import {
  applyGameAction,
  createGame,
  getCurrentPawn,
  getLegalGameActions,
  isGameFinished,
  type GameState,
} from "@kingdomino/game-core";
import { describe, expect, it } from "vitest";

import { DOMINOS } from "./dominos.js";

interface SimulationResult {
  readonly state: GameState;
  readonly actionCount: number;
}

function createRealGame(seed: string | number): GameState {
  return createGame({
    catalog: DOMINOS,
    playerIds: ["player-one", "player-two"],
    seed,
  });
}

function simulate(seed: string | number): SimulationResult {
  let state = createRealGame(seed);
  let actionCount = 0;

  while (!isGameFinished(state)) {
    const actions = getLegalGameActions(state);
    if (actions.length === 0) {
      throw new Error("A non-finished game must always expose a legal action.");
    }
    state = applyGameAction(state, actions[0]);
    actionCount += 1;
    if (actionCount > 120) {
      throw new Error("The real-catalog simulation did not terminate.");
    }
  }

  return { state, actionCount };
}

function resolvedDominoIds(state: GameState): readonly string[] {
  const placed = state.players.flatMap(({ kingdom }) =>
    [...new Set(kingdom.cells.map(({ cell }) => cell.dominoId))],
  );
  const discarded = state.discardedDominos.map(({ dominoId }) => dominoId);
  return [...placed, ...discarded];
}

describe("game flow with the real domino catalog", () => {
  it("creates reproducible games for several seeds", () => {
    for (const seed of ["real-alpha", "real-beta", 2026]) {
      const first = createRealGame(seed);
      const second = createRealGame(seed);

      expect(second.drawOrder).toEqual(first.drawOrder);
      expect(second.phase).toEqual(first.phase);
      expect(new Set(first.drawOrder).size).toBe(60);
    }
  });

  it.each(["real-alpha", "real-beta", 2026])(
    "finishes a complete game for seed %s",
    (seed) => {
      const { state, actionCount } = simulate(seed);
      const ids = resolvedDominoIds(state);
      const placed = new Set(
        state.players.flatMap(({ kingdom }) =>
          kingdom.cells.map(({ cell }) => cell.dominoId),
        ),
      );
      const impossible = state.discardedDominos.filter(
        ({ reason }) => reason === "unplaceable",
      );
      const drawDiscards = state.discardedDominos.filter(
        ({ reason }) => reason === "draw",
      );

      expect(state.phase).toEqual({ kind: "finished", round: 12 });
      expect(state.drawCursor).toBe(60);
      expect(actionCount).toBe(96);
      expect(placed.size + impossible.length).toBe(48);
      expect(drawDiscards).toHaveLength(12);
      expect(ids).toHaveLength(60);
      expect(new Set(ids).size).toBe(60);
      expect(getCurrentPawn(state)).toBeUndefined();
      expect(getLegalGameActions(state)).toEqual([]);
    },
  );

  it("encounters mandatory discards when real placements become impossible", () => {
    const results = ["real-alpha", "real-beta", 2026].map(simulate);
    const impossible = results.flatMap(({ state }) =>
      state.discardedDominos.filter(({ reason }) => reason === "unplaceable"),
    );

    expect(impossible.length).toBeGreaterThan(0);
  });
});
