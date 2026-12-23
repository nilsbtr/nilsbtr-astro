import { describe, expect, it } from "vitest";

import { createSettling } from "./settle";

const FRAME = 1 / 60;

/** A scene of 1000 pixels that can rest at its start, its middle and its end. */
const stopAt = (start: number) => ({
  scene: { rest: (progress: number) => Math.round(progress * 2) / 2 },
  start,
  end: start + 1000,
  drift: 0,
});

/** Lets the page stand still at `scroll`. */
function wait(settle: ReturnType<typeof createSettling>, scroll: number, seconds: number) {
  let isSettling = false;
  for (let time = 0; time < seconds; time += FRAME) isSettling = settle(scroll, FRAME);
  return isSettling;
}

describe("createSettling", () => {
  it("leaves a scene alone while someone scrolls", () => {
    const stop = stopAt(0);
    const settle = createSettling([stop]);
    for (let scroll = 100; scroll < 400; scroll += 5) settle(scroll, FRAME);
    expect(stop.drift).toBe(0);
  });

  it("brings the scene to the nearest place to rest, and then stops", () => {
    const stop = stopAt(0);
    const settle = createSettling([stop]);
    expect(wait(settle, 400, 0.3)).toBe(true);
    expect(stop.drift).toBeGreaterThan(0);
    expect(wait(settle, 400, 3)).toBe(false);
    expect(stop.drift).toBeCloseTo(0.1, 6);
  });

  it("gives the scene back to whoever scrolls on", () => {
    const stop = stopAt(0);
    const settle = createSettling([stop]);
    wait(settle, 400, 3);
    let last = stop.drift;
    for (let scroll = 401; scroll < 460; scroll++) {
      settle(scroll, FRAME);
      expect(stop.drift).toBeLessThanOrEqual(last);
      last = stop.drift;
    }
    expect(stop.drift).toBe(0);
  });

  it("drops the rest at once when the page leaves the scene", () => {
    const stop = stopAt(0);
    const settle = createSettling([stop]);
    wait(settle, 400, 3);
    settle(5000, FRAME);
    expect(stop.drift).toBe(0);
  });

  it("only moves the scene that is on screen, and none that can't rest", () => {
    const first = stopAt(0);
    const second = stopAt(2000);
    const plain = { ...stopAt(2000), scene: {} };
    wait(createSettling([first, second, plain]), 2400, 3);
    expect([first.drift, plain.drift]).toEqual([0, 0]);
    expect(second.drift).toBeCloseTo(0.1, 6);
  });
});
