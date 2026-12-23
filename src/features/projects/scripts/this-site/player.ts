import { clamp, easeInOut, lerp } from "@/lib/motion/math";

import type { Page } from "./page";

/** How fast it plays by itself, in pixels per second: in a scene, and on the way to the next. */
const SPEED_IN_SCENE = 500;
const SPEED_BETWEEN = 1250;
/** How long it takes to get to a stop, in milliseconds. */
const TRIP = 900;

type Settings = {
  /** From where to where the page stands still while something happens. */
  isInScene: (top: number) => boolean;
  /** It has started or stopped, on request or at the end of the page. */
  onChange: (isPlaying: boolean) => void;
};

/** Scrolls the page like somebody would who reads along. Runs with `advance`, once a frame. */
export function createPlayer(page: Page, { isInScene, onChange }: Settings) {
  let isPlaying = false;
  /** Where it plays, as the browser rounds the real scroll position. */
  let playhead = 0;
  let speed = 0;
  /** On its way to a stop the dot shows what lies between. */
  let trip: { from: number; to: number; elapsed: number } | null = null;

  function setPlaying(next: boolean) {
    isPlaying = next;
    trip = null;
    speed = 0;
    if (next) playhead = page.scrolled >= page.reach - 2 ? 0 : page.scrolled;
    onChange(next);
  }

  return {
    get isPlaying() {
      return isPlaying;
    },
    setPlaying,

    travelTo(top: number) {
      setPlaying(false);
      trip = { from: page.scrolled, to: top, elapsed: 0 };
    },

    advance(seconds: number) {
      if (isPlaying) {
        const wanted = isInScene(playhead) ? SPEED_IN_SCENE : SPEED_BETWEEN;
        speed += (wanted - speed) * Math.min(1, seconds * 5);
        playhead = Math.min(page.reach, playhead + speed * seconds);
        page.scrollTo(playhead);
        if (playhead >= page.reach) setPlaying(false);
      }
      if (trip) {
        trip.elapsed += seconds * 1000;
        const t = clamp(trip.elapsed / TRIP);
        page.scrollTo(lerp(trip.from, trip.to, easeInOut(t)));
        if (t === 1) trip = null;
      }
    },
  };
}
