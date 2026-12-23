import { gsap } from "gsap";

import { clamp, query } from "@/lib/motion/math";

const ZOOM = 2.5;

export type Loupe = ReturnType<typeof createLoupe>;

/**
 * A magnifying glass over the player: a second player, enlarged and seen
 * through a circle. It shows the old state for a moment before it changes, so
 * there is something to compare.
 */
export function createLoupe(player: HTMLElement) {
  const bench = player.parentElement!;
  const glass = query<HTMLElement>(bench, "[data-loupe]");
  const view = query<HTMLElement>(glass, "[data-loupe-view]");
  const guides = query<SVGSVGElement>(glass, "[data-guides]");

  const copy = player.cloneNode(true) as HTMLElement;
  copy.removeAttribute("data-player");
  copy.querySelector("[data-play]")?.removeAttribute("data-play");
  view.prepend(copy);

  /** What it looks at, where it is, both in pixels of the player, and how open it is. */
  const state = { x: 0, y: 0, left: 0, top: 0, scale: 0 };
  let isOpen = false;
  let change: gsap.core.Tween | null = null;

  function setLevel(level: number, isInstant = false) {
    copy.classList.toggle("is-measuring", isInstant);
    copy.dataset.level = String(level);
    if (!isInstant) return;
    void copy.offsetWidth;
    copy.classList.remove("is-measuring");
  }

  function draw() {
    const half = glass.offsetWidth / 2;
    glass.style.transform = `translate(${state.left - half}px, ${state.top - half}px) scale(${state.scale})`;
    view.style.transform = `translate(${half - state.x * ZOOM}px, ${half - state.y * ZOOM}px) scale(${ZOOM})`;
  }

  return {
    guides,

    /** Shows the old state for `wait` seconds first. */
    lookAt({ x, y }: { x: number; y: number }, level: number, wait: number) {
      const half = glass.offsetWidth / 2;
      const em = parseFloat(getComputedStyle(player).fontSize);
      const { offsetWidth: width, offsetHeight: height } = player;
      view.style.width = `${width}px`;
      view.style.height = `${height}px`;

      // How far it may stick out sideways without leaving the window.
      const left = bench.getBoundingClientRect().left;
      const right = document.documentElement.clientWidth - left - width;
      const overhang = Math.min(3 * em, left - 6, right - 6);

      // On top of each other, the headline ends right above the player.
      const headline = bench.closest(".stage")?.querySelector("h2")?.getBoundingClientRect();
      const isBelow = headline !== undefined && headline.right > left + width / 2;
      const above = isBelow ? bench.getBoundingClientRect().top - headline.bottom - 4 : Infinity;

      // Over the thing itself, as far as that stays clear of the text around the player.
      const next = {
        x,
        y,
        left: clamp(x, half - overhang, width - half + overhang),
        top: clamp(y, half - Math.min(1.1 * em, above), height - half + 0.6 * em),
      };

      if (!isOpen) Object.assign(state, next);
      isOpen = true;
      // What it looked like before, from whichever side one comes.
      setLevel(level - 1, true);
      glass.style.visibility = "visible";
      gsap.to(state, {
        ...next,
        scale: 1,
        duration: 0.22,
        ease: "power3.out",
        overwrite: true,
        onUpdate: draw,
      });
      change?.kill();
      change = gsap.delayedCall(wait, () => setLevel(level));
    },

    close() {
      if (!isOpen) return;
      isOpen = false;
      change?.kill();
      gsap.to(state, {
        scale: 0,
        duration: 0.3,
        ease: "power3.in",
        overwrite: true,
        onUpdate: draw,
        onComplete: () => void (glass.style.visibility = "hidden"),
      });
    },
  };
}
