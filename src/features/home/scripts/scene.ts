import type { Pose } from "@/lib/motion/math";

/**
 * One clause of the sentence. A scene never listens to the scroll itself: the
 * journey tells it how far along it is, from 0 to 1.
 */
export type Scene = {
  /** Reads the layout again, after a resize or once fonts have loaded. */
  measure: () => void;
  update: (progress: number) => void;
  /** Where the dot is at a given progress. */
  pose: (progress: number) => Pose;
  /** Where the ground ends, for a scene the dot leaves by rolling off an edge. */
  readonly edge?: { x: number; y: number };
  /**
   * Called every frame while the scene is on screen, for motion that outlasts
   * the scroll. Returns whether anything still moves.
   */
  tick?: (seconds: number) => boolean;
  /**
   * Where the scene comes to rest when the scrolling stops at `progress`. That
   * way nothing is left hanging halfway between two states.
   */
  rest?: (progress: number) => number;
};

/** What the journey does for a scene that asks for it. */
export type Tools = {
  /** Floods the window with sand from this spot, or stops doing so. */
  flood: (pose: Pose | null) => void;
  /** Scrolls the page to where the scene is this far along. */
  seek: (progress: number) => void;
};

export type CreateScene = (stage: HTMLElement, tools: Tools) => Scene;
