import { describe, expect, it } from "vitest";

import {
  WORKOUT,
  beatsRecord,
  drawBar,
  estimateSingle,
  formatClock,
  formatKg,
  volumeOf,
} from "./lift-flow";

/** The plates of a drawing from left to right, as they are written on it. */
const plates = (kg: number) =>
  [...drawBar(kg).drawing.matchAll(/>([\d.]+)<\/text>/g)].map(([, label]) => Number(label));

describe("the bar", () => {
  it("is empty at its own weight, and below", () => {
    expect(plates(20)).toEqual([]);
    expect(plates(10)).toEqual([]);
  });

  it.each([22.5, 60, 72.5, 87.5, 140, 197.5])("carries %s kg, the same on both sides", (kg) => {
    const all = plates(kg);
    const side = all.slice(0, all.length / 2);
    expect(all.slice(all.length / 2)).toEqual(side);
    expect(20 + all.reduce((sum, plate) => sum + plate, 0)).toBe(kg);
    // The heaviest one is loaded first.
    expect(side).toEqual([...side].sort((a, b) => b - a));
  });
});

it("estimates a single repetition after Epley", () => {
  expect(estimateSingle({ kg: 100, reps: 1 })).toBe(100);
  expect(estimateSingle({ kg: 87.5, reps: 6 })).toBeCloseTo(105);
});

describe("a record", () => {
  const [bench] = WORKOUT.exercises;

  it("is a heavier weight, or more repetitions with the same", () => {
    expect(beatsRecord(bench, { kg: 87.5, reps: 1 })).toBe(true);
    expect(beatsRecord(bench, { kg: 85, reps: 9 })).toBe(true);
  });

  it("is not what was done last time", () => {
    expect(beatsRecord(bench, { kg: 85, reps: 8 })).toBe(false);
  });
});

it("adds up what was moved", () => {
  expect(volumeOf([])).toBe(0);
  expect(
    volumeOf([
      { kg: 87.5, reps: 5 },
      { kg: 80, reps: 10 },
    ])
  ).toBe(1237.5);
});

it("writes weights and times like the app", () => {
  expect([80, 82.5, 81.25].map(formatKg)).toEqual(["80", "82.5", "81.25"]);
  expect([0, 9, 60, 180].map(formatClock)).toEqual(["0:00", "0:09", "1:00", "3:00"]);
});
