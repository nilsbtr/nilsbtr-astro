import { type Pose, query } from "@/lib/motion/math";

/** The header, as the sand washes over it, one item after the other. */
export function createHeader() {
  const header = query(document, "[data-header]");
  const items = Array.from(
    header.querySelectorAll<HTMLElement>("[data-header-item]"),
    (element) => ({ element, x: 0, y: 0, isOnSand: false })
  );

  return {
    measure() {
      for (const item of items) {
        const { left, top, width, height } = item.element.getBoundingClientRect();
        item.x = left + width / 2;
        item.y = top + height / 2;
      }
    },

    draw({
      sand,
      isAtEnd,
      isCovered,
      isTraveling,
    }: {
      /** The sand as it spreads, if it does. */
      sand: Pose | null;
      /** The last section is there, which is all sand. */
      isAtEnd: boolean;
      /** Sand covers the window on the way back into the page. */
      isCovered: boolean;
      /** The dot is on its way from one scene to the next. */
      isTraveling: boolean;
    }) {
      for (const item of items) {
        const isOnSand =
          isAtEnd || (sand !== null && Math.hypot(item.x - sand.x, item.y - sand.y) < sand.r);
        if (isOnSand === item.isOnSand) continue;
        item.isOnSand = isOnSand;
        item.element.toggleAttribute("data-on-sand", isOnSand);
      }
      // It only needs a background while something passes beneath it.
      header.toggleAttribute("data-bare", !isAtEnd && !isTraveling);
      header.toggleAttribute("data-on-sand", isAtEnd || isCovered);
    },
  };
}
