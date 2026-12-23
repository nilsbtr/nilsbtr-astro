import { gsap } from "gsap";

import type { createPlayer } from "./player";

/** Shows what a detail does to the player's time, as long as nobody is listening. */
export function createShow(player: ReturnType<typeof createPlayer>) {
  const extra = { count: 0, glide: 0 };
  const update = () => player.showExtra(extra);

  return {
    /** Lets the digits run, first as they were and then as they are. */
    countUp() {
      if (player.isPlaying) return;
      gsap.to(extra, {
        count: 6,
        delay: 0.03,
        duration: 0.85,
        ease: "steps(6)",
        onUpdate: update,
      });
    },

    /** Lets the bar run ahead and return. */
    glide() {
      if (player.isPlaying) return;
      gsap
        .timeline({ onUpdate: update })
        .to(extra, { glide: 0.14, delay: 0.15, duration: 0.7, ease: "power2.inOut" })
        .to(extra, { glide: 0, duration: 0.7, ease: "power2.inOut" }, "+=0.15");
    },

    stop() {
      gsap.killTweensOf(extra);
      extra.count = extra.glide = 0;
      update();
    },
  };
}
