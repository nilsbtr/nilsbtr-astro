/** Where the scenes change their layout. Their styles use the same limits. */
const LAYOUTS = {
  /** The headline is above the picture, not beside it. */
  stacked: "(max-width: 52rem) and (min-height: 34rem)",
  /** A phone held sideways. */
  low: "(max-height: 34rem)",
};

export const isLaidOut = (layout: keyof typeof LAYOUTS) =>
  window.matchMedia(LAYOUTS[layout]).matches;
