import { between, clamp, easeInOut } from "@/lib/motion/math";

/** A point on a cubic curve. */
export function bezier(points: readonly { x: number; y: number }[], t: number) {
  const [a, b, c, d] = points;
  const u = 1 - t;
  const at = (axis: "x" | "y") =>
    u ** 3 * a[axis] + 3 * u * u * t * b[axis] + 3 * u * t * t * c[axis] + t ** 3 * d[axis];
  return { x: at("x"), y: at("y") };
}

/** Moves from step to step with a rest at each, the way one clicks through something. */
export function stepped(progress: number, steps: number, rest: number) {
  const position = clamp(progress) * steps;
  const index = Math.min(Math.floor(position), steps - 1);
  return index + easeInOut(between(position - index, rest, 1));
}

/** Where something that moves in steps comes to rest: on the step that is nearest. */
export function nearestStep(progress: number, steps: number, rest: number) {
  const position = clamp(progress) * steps;
  const index = Math.min(Math.floor(position), steps - 1);
  const along = position - index;
  if (along <= rest) return progress;
  return (index + (along < (1 + rest) / 2 ? rest : 1)) / steps;
}

export const nearest = (value: number, candidates: readonly number[]) =>
  candidates.reduce((a, b) => (Math.abs(b - value) < Math.abs(a - value) ? b : a));
