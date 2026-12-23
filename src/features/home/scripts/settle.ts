import { lerp } from "@/lib/motion/math";

import type { Scene } from "./scene";

/** What settling has to know about a stretch of scrolling. */
type Settling = {
  scene: Pick<Scene, "rest">;
  start: number;
  end: number;
  /** How far the scene has moved on by itself, to where it can rest. */
  drift: number;
};

/** A scene settles once nobody has scrolled for this long, in seconds. */
const PATIENCE = 0.18;

/** Whoever stops halfway between two states gets to see the nearer one. */
export function createSettling(stops: readonly Settling[]) {
  /** For how long nobody has scrolled, in seconds. */
  let idle = 0;
  let restingAt = -1;

  /** Moves the scenes on by as much as belongs in this frame. Returns whether one still moves. */
  return (scroll: number, seconds: number) => {
    idle = scroll === restingAt ? idle + seconds : 0;
    restingAt = scroll;
    let isSettling = false;
    for (const stop of stops) {
      const { scene, start, end } = stop;
      if (!scene.rest || end === start) continue;
      const progress = (scroll - start) / (end - start);
      const isInside = progress > 0 && progress < 1;
      const isLeft = isInside && idle > PATIENCE;
      const target = isLeft ? scene.rest(progress) - progress : 0;
      if (stop.drift === target) continue;
      const isClose = !isInside || Math.abs(target - stop.drift) < 0.0004;
      const speed = isLeft ? 10 : 20;
      stop.drift = isClose ? target : lerp(target, stop.drift, Math.exp(-seconds * speed));
      isSettling = true;
    }
    return isSettling;
  };
}
