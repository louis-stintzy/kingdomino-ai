import { describe, expect, it } from "vitest";

import type { DominoDefinition } from "../domino.js";
import { validateCatalog } from "./game.config.js";

const validCatalog: readonly DominoDefinition[] = Array.from(
  { length: 60 },
  (_, index) => ({
    id: `D${index + 1}`,
    draftOrder: index + 1,
    expansion: "base",
    tiles: [
      { terrain: "wheat", crowns: 0 },
      { terrain: "forest", crowns: 1 },
    ],
  }),
);

function replaceDomino(
  index: number,
  replacement: DominoDefinition,
): readonly DominoDefinition[] {
  return validCatalog.map((domino, currentIndex) =>
    currentIndex === index ? replacement : domino,
  );
}

describe("validateCatalog", () => {
  it("accepts a complete well-formed catalog", () => {
    expect(() => validateCatalog(validCatalog)).not.toThrow();
  });

  it("requires exactly 60 dominos", () => {
    expect(() => validateCatalog(validCatalog.slice(0, 59))).toThrow(
      /exactly 60/,
    );
  });

  it("rejects empty and duplicate ids", () => {
    expect(() =>
      validateCatalog(
        replaceDomino(0, { ...validCatalog[0], id: "   " }),
      ),
    ).toThrow(/non-empty/);
    expect(() =>
      validateCatalog(
        replaceDomino(1, { ...validCatalog[1], id: validCatalog[0].id }),
      ),
    ).toThrow(/id must be unique/);
  });

  it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects non-integer or non-finite draftOrder %s",
    (draftOrder) => {
      expect(() =>
        validateCatalog(
          replaceDomino(0, { ...validCatalog[0], draftOrder }),
        ),
      ).toThrow(/finite integer/);
    },
  );

  it.each([0, 61])("rejects out-of-range draftOrder %s", (draftOrder) => {
    expect(() =>
      validateCatalog(replaceDomino(0, { ...validCatalog[0], draftOrder })),
    ).toThrow(/between 1 and 60/);
  });

  it("rejects duplicate draft orders", () => {
    expect(() =>
      validateCatalog(
        replaceDomino(1, {
          ...validCatalog[1],
          draftOrder: validCatalog[0].draftOrder,
        }),
      ),
    ).toThrow(/draft order must be unique/);
  });

  it.each([-1, 0.5, Number.POSITIVE_INFINITY])(
    "rejects invalid crown count %s",
    (crowns) => {
      expect(() =>
        validateCatalog(
          replaceDomino(0, {
            ...validCatalog[0],
            tiles: [validCatalog[0].tiles[0], { terrain: "forest", crowns }],
          }),
        ),
      ).toThrow(/non-negative finite integers/);
    },
  );

  it("rejects an unknown terrain at runtime", () => {
    const invalid = {
      ...validCatalog[0],
      tiles: [
        { terrain: "desert", crowns: 0 },
        validCatalog[0].tiles[1],
      ],
    } as unknown as DominoDefinition;

    expect(() => validateCatalog(replaceDomino(0, invalid))).toThrow(
      /Unknown terrain/,
    );
  });
});
