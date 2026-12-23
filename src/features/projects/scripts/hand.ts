import { boxWithin, query } from "@/lib/motion/math";

import { onLeave } from "./wake";

const pause = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

const STEPS = 18;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** Signs of somebody who wants to do it themselves. */
const USES = ["pointerdown", "click", "input", "keydown", "focusin"] as const;

/**
 * The dot, as it lends a hand inside an exhibit. It stays where its light was,
 * hops to whatever it wants to press, and leaves as soon as a visitor takes
 * over or the dot has to go on to the next project.
 */
export function createHand(exhibit: HTMLElement) {
  const hand = query(exhibit, "[data-hand]");
  const stage = hand.parentElement as HTMLElement;
  let at = { x: 0, y: 0 };
  let isHere = false;
  let isUsed = false;

  const middleOf = (element: Element) => {
    const { x, y, width, height } = boxWithin(element, stage);
    return { x: x + width / 2, y: y + height / 2 };
  };

  function leave() {
    if (!isHere) return;
    isHere = false;
    for (const type of USES) exhibit.removeEventListener(type, use);
    hand.animate({ scale: [1, 0] }, { duration: 180, easing: "ease-in", fill: "forwards" });
  }

  function use(event: Event) {
    // A finger that comes down may only want to scroll.
    const mayScroll =
      event.type === "pointerdown" && (event as PointerEvent).pointerType !== "mouse";
    if (mayScroll) return;
    isUsed = true;
    leave();
  }

  async function move(to: { x: number; y: number }, duration: number, height = 0) {
    const from = at;
    const path = Array.from({ length: STEPS + 1 }, (_, step) => {
      const t = ease(step / STEPS);
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t - height * 4 * t * (1 - t);
      return `${x}px ${y}px`;
    });
    await hand.animate({ translate: path }, { duration, fill: "forwards" }).finished;
    at = to;
    return isHere;
  }

  return {
    leave,

    get isUsed() {
      return isUsed;
    },

    /** Shows up where the disc has its middle, as that is where the dot went. */
    arrive() {
      isHere = true;
      at = middleOf(query(exhibit, "[data-disc]"));
      hand.style.translate = `${at.x}px ${at.y}px`;
      hand.style.visibility = "visible";
      for (const type of USES) exhibit.addEventListener(type, use);
      onLeave(exhibit, leave);
    },

    /** Resolves to whether it got there. */
    async hop(target: Element, { duration = 420, height = 36, wait = 0 } = {}) {
      if (wait) await pause(wait);
      if (!isHere || !(await move(middleOf(target), duration, height))) return false;
      // It gives as it lands, like it does everywhere else.
      hand.animate({ scale: ["1.3 0.68", "0.94 1.08", "1 1"] }, { duration: 260 });
      return true;
    },

    /** Gets out of the way of what it has just done. */
    async stepAside(x: number, y: number) {
      await pause(110);
      if (isHere) await move({ x: at.x + x, y: at.y + y }, 170);
    },
  };
}
