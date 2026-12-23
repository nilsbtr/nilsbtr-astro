import { type Pose, clamp, lerp } from "./math";

type Point = { x: number; y: number };
export type Box = Point & {
  width: number;
  height: number;
  /** How far the dot may overlap it, in pixels. Text allows nothing. */
  slack?: number;
};

/** The dot keeps this far away from text, and from the edges of the window. */
const CLEARANCE = 9;
const EDGE = 4;

const CELL = 6;
/** Distances beyond this don't matter. */
const FAR = 72;
const SAMPLES = 44;

/** A grid of how far every spot between two scenes is from the nearest text. */
function chart(boxes: Box[], top: number, width: number, height: number) {
  const columns = Math.ceil(width / CELL) + 1;
  const rows = Math.ceil(height / CELL) + 1;
  const cells = new Float32Array(columns * rows).fill(FAR);

  for (const box of boxes) {
    const { slack = 0 } = box;
    const right = box.x + box.width;
    const y = box.y - top;
    const bottom = y + box.height;
    const lastRow = Math.min(rows - 1, Math.ceil((bottom + FAR) / CELL));
    const lastColumn = Math.min(columns - 1, Math.ceil((right + FAR) / CELL));
    for (let row = Math.max(0, Math.floor((y - FAR) / CELL)); row <= lastRow; row++) {
      const dy = Math.max(y - row * CELL, row * CELL - bottom, 0);
      for (let i = Math.max(0, Math.floor((box.x - FAR) / CELL)); i <= lastColumn; i++) {
        const dx = Math.max(box.x - i * CELL, i * CELL - right, 0);
        const distance = Math.hypot(dx, dy) + slack;
        const cell = row * columns + i;
        if (distance < cells[cell]) cells[cell] = distance;
      }
    }
  }

  return (x: number, y: number) => {
    const row = Math.round((y - top) / CELL);
    if (row < 0 || row >= rows) return FAR;
    return cells[row * columns + clamp(Math.round(x / CELL), 0, columns - 1)];
  };
}

/**
 * A route as numbers to play with: where the line heads at the start, a point
 * it passes and in which direction, and where it arrives from. In shares of
 * the window, seen from the start and the end.
 */
export type Shape = readonly [
  startX: number,
  startY: number,
  viaX: number,
  viaY: number,
  headingX: number,
  headingY: number,
  endX: number,
  endY: number,
];

/** A single curve: where its two handles are, in shares of the window from either end. */
export type Curve = readonly [startX: number, startY: number, endX: number, endY: number];

/** Ways for a clear page, of which `findRoute` bends the best one around what is there. */
export type Drafts = readonly (Shape | Curve)[];

type Leg = {
  from: Pose;
  to: Pose;
  width: number;
  height: number;
  /** Rolls straight to here first, before the line begins. */
  edge?: Point;
};

const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** The same line, cut in half, so both halves can be bent. */
function toShape([startX, startY, endX, endY]: Curve, { from, to, width, height }: Leg): Shape {
  const start = { x: from.x + startX * width, y: from.y + startY * height };
  const end = { x: to.x + endX * width, y: to.y + endY * height };
  const handles = middle(start, end);
  const before = middle(from, start);
  const after = middle(end, to);
  const via = middle(middle(before, handles), middle(handles, after));
  const next = middle(handles, after);
  return [
    (before.x - from.x) / width,
    (before.y - from.y) / height,
    via.x / width,
    (via.y - from.y) / (to.y - from.y),
    (next.x - via.x) / width,
    (next.y - via.y) / height,
    (after.x - to.x) / width,
    (after.y - to.y) / height,
  ];
}

/** The control points of the two curves a route consists of. */
function toCurves(shape: readonly number[], { from, to, width, height }: Leg): Point[] {
  const [startX, startY, viaX, viaY, headingX, headingY, endX, endY] = shape;
  const via = { x: viaX * width, y: lerp(from.y, to.y, viaY) };
  return [
    from,
    { x: from.x + startX * width, y: from.y + startY * height },
    { x: via.x - headingX * width, y: via.y - headingY * height },
    via,
    { x: via.x + headingX * width, y: via.y + headingY * height },
    { x: to.x + endX * width, y: to.y + endY * height },
    to,
  ];
}

/**
 * `path` is the line, `lead` how long it runs straight along the ground first.
 *
 * Finds a line from one scene to the next that stays off the words, starting
 * from shapes drawn by hand and changing them no more than necessary.
 */
export function findRoute(
  { edge, ...whole }: Leg,
  drafts: Drafts,
  boxes: Box[]
): { path: string; lead: number } {
  const leg = edge ? { ...whole, from: { ...whole.from, ...edge } } : whole;
  const { from, to, width, height } = leg;
  const top = Math.min(from.y, to.y) - height * 0.25;
  const distanceAt = chart(boxes, top, width, Math.abs(to.y - from.y) + height * 0.5);

  const costOf = (shape: readonly number[], origin: Shape, limit: number) => {
    let cost = 0;
    for (let i = 0; i < shape.length; i++) cost += (shape[i] - origin[i]) ** 2 * 4;

    const points = toCurves(shape, leg);
    let last: Point = from;
    let angle: number | null = null;
    for (let i = 1; i <= SAMPLES; i++) {
      const along = (i / SAMPLES) * 2;
      const offset = along > 1 ? 3 : 0;
      const t = along > 1 ? along - 1 : along;
      const u = 1 - t;
      const [a, b, c, d] = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
      const x =
        a * points[offset].x +
        b * points[offset + 1].x +
        c * points[offset + 2].x +
        d * points[offset + 3].x;
      const y =
        a * points[offset].y +
        b * points[offset + 1].y +
        c * points[offset + 2].y +
        d * points[offset + 3].y;
      const r = lerp(from.r, to.r, along / 2);

      const need = r + CLEARANCE;
      cost += clamp((need - distanceAt(x, y)) / need) ** 2 * 1.6;
      const outside = Math.max(r + EDGE - x, x + r + EDGE - width, 0);
      cost += (outside / 12) ** 2;

      // Kinks are as bad as covered words.
      const step = Math.hypot(x - last.x, y - last.y);
      if (step > 1) {
        const next = Math.atan2(y - last.y, x - last.x);
        if (angle !== null) {
          const turn = Math.abs(Math.atan2(Math.sin(next - angle), Math.cos(next - angle)));
          // How tight the bend is, whatever the length of a sample: 1 is a radius of 90 pixels.
          const tightness = (turn / step) * 90;
          cost += Math.max(0, tightness - 0.8) ** 2 * 0.16;
        }
        angle = next;
      }
      last = { x, y };
      if (cost >= limit) return Infinity;
    }
    return cost;
  };

  const shapes = drafts.map((draft) => (draft.length === 4 ? toShape(draft, leg) : draft));
  let best: { shape: readonly number[]; cost: number } = { shape: shapes[0], cost: Infinity };
  for (const origin of shapes) {
    let shape: number[] = [...origin];
    let cost = costOf(shape, origin, Infinity);
    for (let step = 0.16; step > 0.008; step *= 0.6) {
      for (let round = 0, hasImproved = true; hasImproved && round < 6; round++) {
        hasImproved = false;
        for (let i = 0; i < shape.length; i++) {
          for (const change of [step, -step]) {
            const next = [...shape];
            next[i] += change;
            const nextCost = costOf(next, origin, cost);
            if (nextCost >= cost) continue;
            shape = next;
            cost = nextCost;
            hasImproved = true;
          }
        }
      }
    }
    if (cost < best.cost) best = { shape, cost };
  }

  const [a, b, c, d, e, f, g] = toCurves(best.shape, leg).map(
    ({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`
  );
  const { x, y } = whole.from;
  const lead = edge ? `M${x.toFixed(1)} ${y.toFixed(1)}L${a}` : `M${a}`;
  return {
    path: `${lead}C${b} ${c} ${d}C${e} ${f} ${g}`,
    lead: edge ? Math.hypot(edge.x - x, edge.y - y) : 0,
  };
}

type Obstacles = {
  /** Selects what is read line by line. */
  text: string;
  /** Selects what counts as a whole. */
  solid: string;
  /** Selects panels: the dot may overlap their edge a little, and nothing inside them counts. */
  panels?: string;
};

/** How far the dot may overlap the edge of a panel, in pixels. */
const PANEL_SLACK = 12;

/** What the dot should not cover in a stage. */
export function readObstacles(stage: HTMLElement, { text, solid, panels }: Obstacles): Box[] {
  const origin = stage.getBoundingClientRect();
  const boxes: Box[] = [];
  const add = ({ left, top, width, height }: DOMRect, slack = 0) => {
    if (width < 1) return;
    const box = { x: left - origin.left, y: top - origin.top, width, height, slack };
    // Letters that were split for an animation become words again.
    const last = boxes.at(-1);
    if (last && Math.abs(last.y - box.y) < 2 && box.x - (last.x + last.width) < 12) {
      last.width = Math.max(last.width, box.x + box.width - last.x);
    } else {
      boxes.push(box);
    }
  };
  const isInPanel = (element: Element) => panels !== undefined && element.closest(panels) !== null;

  const range = document.createRange();
  for (const element of stage.querySelectorAll(text)) {
    if (isInPanel(element) || element.closest('[aria-hidden="true"]')) continue;
    // Text by text, as a split headline also holds a hidden copy for screen readers.
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const { parentElement } = walker.currentNode;
      if (!parentElement?.offsetWidth || parentElement.offsetWidth <= 1) continue;
      range.selectNodeContents(walker.currentNode);
      for (const rect of range.getClientRects()) add(rect);
    }
  }
  for (const element of stage.querySelectorAll(solid)) {
    if (!isInPanel(element)) add(element.getBoundingClientRect());
  }
  if (panels) {
    for (const panel of stage.querySelectorAll(panels)) {
      add(panel.getBoundingClientRect(), PANEL_SLACK);
    }
  }

  // A line box is taller than its letters.
  return boxes.map((box) => ({
    ...box,
    y: box.y + box.height * 0.14,
    height: box.height * 0.72,
  }));
}
