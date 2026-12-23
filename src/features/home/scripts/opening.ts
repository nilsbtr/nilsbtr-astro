import { animate } from "animejs/animation";
import { splitText } from "animejs/text";
import { stagger } from "animejs/utils";
import { gsap } from "gsap";

import { type Pose, query } from "@/lib/motion/math";

/** How long the full stop falls before the pen is done with the name, in seconds. */
const FALL_TIME = 0.42;

/** What the opening adds to the dot, wherever that is. */
export type Drop = {
  y: number;
  squash: number;
  /** The light it brings along, from 0 to 1. */
  light: number;
  /** How far it has pulled the first line out by itself, in pixels. */
  tug: number;
};

/**
 * Hints at where this is going: the full stop pulls out the first bit of its
 * line, and the line snaps it back.
 */
function invite(drop: Drop, radius: number) {
  if (window.scrollY > 4) return;
  const pull = gsap
    .timeline({ delay: 1.2, repeat: 1, repeatDelay: 4 })
    .to(drop, { squash: 0.18, duration: 0.14, ease: "power2.out" })
    .to(drop, { squash: 0, duration: 0.16, ease: "power2.out" })
    .to(drop, { tug: radius + 44, duration: 0.5, ease: "power3.out" }, "<")
    .to(drop, { tug: 0, duration: 0.2, ease: "power3.in" }, "+=0.12")
    .to(drop, { squash: 0.24, duration: 0.06, ease: "power2.out" })
    .to(drop, { squash: 0, duration: 0.5, ease: "elastic.out(1, 0.4)" });
  const stopPulling = () => {
    pull.kill();
    gsap.to(drop, { tug: 0, duration: 0.15 });
    gsap.to(drop, { squash: 0, duration: 0.3 });
  };
  window.addEventListener("scroll", stopPulling, { once: true, passive: true });
}

/** The pen writes the name, the full stop drops onto it, and the line below feels it. */
export function playOpening(hero: HTMLElement, drop: Drop, landing: Pose) {
  if (window.scrollY > 40) return;

  const name = query<SVGSVGElement>(hero, ".handwriting");
  const letters = name.querySelectorAll("g");
  const { chars } = splitText(query(hero, "[data-lead]"), { chars: true });
  // The browser has been writing since the first paint; find out how far it is.
  const strokes = name.getAnimations({ subtree: true });
  const remaining = Math.max(
    0,
    ...strokes.map((stroke) => {
      const end = Number(stroke.effect?.getComputedTiming().endTime ?? 0);
      return (end - Number(stroke.currentTime ?? 0)) / 1000;
    })
  );

  // From just above the window.
  drop.y = -(landing.y + landing.r * 2 + 24);
  drop.light = 0;
  const opening = gsap
    .timeline({
      delay: Math.max(0, remaining - 0.25),
      onComplete: () => invite(drop, landing.r),
    })
    .to(drop, { y: 0, duration: FALL_TIME, ease: "power2.in" })
    .add(() => {
      animate(letters, {
        translateY: [0, -9, 0],
        duration: 520,
        delay: stagger(40, { from: "last" }),
        ease: "inOutSine",
      });
      // The knock travels on to the words underneath, from where the dot landed.
      animate(chars, {
        y: [0, "0.1em", "-0.04em", 0],
        duration: 480,
        delay: stagger(16, { from: "last", start: 90 }),
        ease: "inOutSine",
      });
    })
    .to(drop, { squash: 0.32, duration: 0.07, ease: "power2.out" })
    .to(drop, { light: 1, duration: 1.1, ease: "power2.out" }, "<")
    .to(drop, { squash: 0, duration: 0.14, ease: "power2.in" }, "<0.07")
    .to(drop, { y: -0.09 * window.innerHeight, duration: 0.24, ease: "power2.out" }, "<0.05")
    .to(drop, { y: 0, duration: 0.24, ease: "power2.in" })
    .to(drop, { squash: 0.14, duration: 0.06, ease: "power2.out" })
    .to(drop, { squash: 0, duration: 0.5, ease: "elastic.out(1, 0.4)" });

  // Whoever scrolls right away should not have to wait for any of it.
  const skip = () => {
    for (const stroke of strokes) stroke.updatePlaybackRate(8);
    if (opening.progress() < 1) opening.timeScale(8);
  };
  window.addEventListener("scroll", skip, { once: true, passive: true });
}
