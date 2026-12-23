import { gsap } from "gsap";

import { CLAUSES, type Clause } from "@/config/navigation";
import { lerp, query } from "@/lib/motion/math";

import { SCENES } from "../scenes";

type Track = { stage: HTMLElement; start: number; end: number };

/** Links in the last section lead back into the sentence: to the right moment, not to the edge of a scene. */
export function bindWayBack(
  contact: HTMLElement,
  {
    trackOf,
    jumpTo,
    curtain,
  }: {
    trackOf: (clause: Clause) => Track;
    jumpTo: (scroll: number) => void;
    /** `share` is how much of the window the sand still covers. */
    curtain: { share: number };
  }
) {
  contact.addEventListener("click", (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const clause = CLAUSES.find((id) => link?.hash === `#${id}`);
    if (!clause) return;
    event.preventDefault();
    window.history.pushState(null, "", `#${clause}`);
    const { stage, start, end } = trackOf(clause);
    // The sand withdraws to wherever the dot is by then.
    curtain.share = 1;
    const top = Math.round(lerp(start, end, SCENES[clause].entrance));
    window.scrollTo({ top, behavior: "instant" });
    jumpTo(top);
    gsap.to(curtain, {
      share: 0,
      duration: 0.6,
      delay: 0.05,
      ease: "power2.inOut",
      overwrite: true,
    });
    const title = query(stage, "h2");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  });
}
