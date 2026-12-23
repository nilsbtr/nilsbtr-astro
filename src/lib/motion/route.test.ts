import { describe, expect, it } from "vitest";

import { type Box, type Curve, findRoute } from "./route";

const WINDOW = { width: 1200, height: 800 };
const RADIUS = 8;
const from = { x: 200, y: 700, r: RADIUS };
const to = { x: 900, y: 1500, r: RADIUS };
const STRAIGHT: Curve = [0.2, 0.33, -0.2, -0.33];

/** Points along a route, read back from the path that is drawn. */
function walk(path: string) {
  const [start, ...numbers] = path.split("C").map((part) => part.match(/-?[\d.]+/g)!.map(Number));
  let [x, y] = start.slice(-2);
  return numbers.flatMap(([x1, y1, x2, y2, x3, y3]) => {
    const points = Array.from({ length: 50 }, (_, i) => {
      const t = (i + 1) / 50;
      const u = 1 - t;
      const mix = (a: number, b: number, c: number, d: number) =>
        u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d;
      return { x: mix(x, x1, x2, x3), y: mix(y, y1, y2, y3) };
    });
    [x, y] = [x3, y3];
    return points;
  });
}

const distanceTo = (box: Box, { x, y }: { x: number; y: number }) =>
  Math.hypot(
    Math.max(box.x - x, x - box.x - box.width, 0),
    Math.max(box.y - y, y - box.y - box.height, 0)
  );

const closest = (box: Box, path: string) =>
  Math.min(...walk(path).map((point) => distanceTo(box, point)));

describe("the way of the dot", () => {
  it("starts and ends where it should", () => {
    const { path, lead } = findRoute({ from, to, ...WINDOW }, [STRAIGHT], []);
    expect(path).toMatch(/^M200\.0 700\.0C/);
    expect(path).toMatch(/ 900\.0 1500\.0$/);
    expect(lead).toBe(0);
  });

  it("bends around words that are in the way", () => {
    const words: Box = { x: 420, y: 1060, width: 260, height: 60 };
    const free = findRoute({ from, to, ...WINDOW }, [STRAIGHT], []).path;
    const bent = findRoute({ from, to, ...WINDOW }, [STRAIGHT], [words]).path;

    expect(closest(words, free)).toBe(0);
    expect(closest(words, bent)).toBeGreaterThan(RADIUS);
  });

  it("stays inside the window", () => {
    const words: Box = { x: 0, y: 1000, width: 1130, height: 90 };
    const { path } = findRoute({ from, to, ...WINDOW }, [STRAIGHT], [words]);
    for (const { x } of walk(path)) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(WINDOW.width);
    }
  });

  it("takes the draft that fits best", () => {
    const words: Box = { x: 60, y: 900, width: 900, height: 300 };
    const right: Curve = [0.9, 0, 0.12, -0.6];
    const { path } = findRoute({ from, to, ...WINDOW }, [STRAIGHT, right], [words]);
    expect(closest(words, path)).toBeGreaterThan(0);
  });

  it("rolls to an edge first, if there is one", () => {
    const edge = { x: 500, y: 700 };
    const { path, lead } = findRoute({ from, to, edge, ...WINDOW }, [STRAIGHT], []);
    expect(path).toMatch(/^M200\.0 700\.0L500\.0 700\.0C/);
    expect(lead).toBe(300);
  });
});
