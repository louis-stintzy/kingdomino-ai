import { describe, expect, it } from "vitest";

import { createSeededRandom, shuffle } from "./game.random.js";

describe("game random generator", () => {
  it("preserves the known Mulberry32 sequence for a textual seed", () => {
    const random = createSeededRandom("reference-seed");

    expect(Array.from({ length: 5 }, () => random())).toEqual([
      0.45578153640963137,
      0.7561242287047207,
      0.26959729567170143,
      0.07847814192064106,
      0.5960218361578882,
    ]);
  });

  it("preserves the known sequence used by a normalized numeric seed", () => {
    const random = createSeededRandom(String(2026));

    expect(Array.from({ length: 5 }, () => random())).toEqual([
      0.7161766169592738,
      0.8602383313700557,
      0.633285271236673,
      0.056688036769628525,
      0.8329205575864762,
    ]);
  });

  it("uses Fisher-Yates without mutating the supplied array", () => {
    const source = [1, 2, 3, 4, 5, 6, 7, 8] as const;
    const result = shuffle(source, createSeededRandom("reference-seed"));

    expect(result).toEqual([5, 8, 7, 3, 1, 2, 6, 4]);
    expect(source).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(result).not.toBe(source);
  });
});
