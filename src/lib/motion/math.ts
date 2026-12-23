/** Where the dot is, in pixels from the top left of the stage it is on. */
export type Pose = {
  x: number;
  y: number;
  r: number;
  /** How flat it is pressed, from 0 to 1. */
  squash?: number;
};

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

/** How far `value` is between two points, from 0 to 1. */
export const between = (value: number, from: number, to: number) =>
  clamp((value - from) / (to - from));

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * How far along its line the dot is when `t` of the way has been scrolled. It
 * starts and stops a little softer than the page; `softness` is how much.
 */
export const glide = (t: number, softness: number) =>
  t - (Math.sin(t * Math.PI * 2) / (Math.PI * 2)) * softness;

/** An element's box relative to its stage, wherever either is scrolled to. */
export function boxWithin(element: Element, stage: Element) {
  const box = element.getBoundingClientRect();
  const origin = stage.getBoundingClientRect();
  return {
    x: box.left - origin.left,
    y: box.top - origin.top,
    width: box.width,
    height: box.height,
  };
}

export function query<T extends Element = HTMLElement>(root: ParentNode, selector: string) {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
