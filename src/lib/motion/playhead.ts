import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/** The scroll position, slightly smoothed, that everything on a page follows. */
export function createPlayhead() {
  gsap.registerPlugin(ScrollTrigger);
  const at = { scroll: window.scrollY };
  // Fingers scroll smoothly as it is, wheels need more help.
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  const follow = gsap.quickTo(at, "scroll", { duration: isTouch ? 0.08 : 0.17, ease: "power2" });

  function jumpTo(scroll: number) {
    follow(scroll, scroll);
    at.scroll = scroll;
  }

  return {
    get scroll() {
      return at.scroll;
    },

    jumpTo,

    /**
     * Follows the page from now on. A jump of more than `leap` windows, such as
     * to an anchor or by the End key, is not something to animate through.
     */
    start({
      leap,
      onScroll,
      onRefresh,
    }: {
      leap: number;
      onScroll?: (scroll: number) => void;
      onRefresh: () => void;
    }) {
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate(self) {
          const target = self.scroll();
          onScroll?.(target);
          if (Math.abs(target - at.scroll) > window.innerHeight * leap) jumpTo(target);
          else follow(target);
        },
        onRefresh,
      });
    },
  };
}
