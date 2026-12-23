import { describe, expect, it } from "vitest";

import { countCopies, describePicks, describeWish, fits } from "./wishlist";

describe("a wish", () => {
  it.each([
    [[[], [], []], "Any copy will do."],
    [[[2], [], []], "DIM looks for Extended Barrel."],
    [
      [[2], [3, 0], [0]],
      "DIM looks for Extended Barrel, Opening Shot or Explosive Payload, and Firefly.",
    ],
    [[[], [0, 1, 2], []], "DIM looks for Explosive Payload, Kinetic Tremors or Osmosis."],
  ])("%j reads well", (picks, sentence) => {
    expect(describeWish(picks)).toBe(sentence);
  });

  it("counts a column without a pick as one that always fits", () => {
    expect(countCopies([[], [], []])).toEqual({ all: 125, fitting: 125 });
    expect(countCopies([[2], [3, 0], [0]])).toEqual({ all: 125, fitting: 2 });
    expect(fits([], 4)).toBe(true);
    expect(fits([1], 4)).toBe(false);
  });

  it("says what a column asks for", () => {
    expect([0, 1, 3].map(describePicks)).toEqual(["Anything", "Must have", "One of 3"]);
  });
});
