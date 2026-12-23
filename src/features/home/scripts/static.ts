import { query } from "@/lib/motion/math";

import { createFiles } from "./files";
import { createPlayer } from "./player";

/**
 * The homepage for visitors who asked for less motion. Every clause is a plain
 * section; the controls still work, they just switch instead of moving.
 */
export function startStatic(root: HTMLElement) {
  const { tabs, select } = createFiles(root);
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
      select(index);
      query(root, "[data-tabs]").style.setProperty("--file", String(index));
    });
  });

  // Nothing moves here, so there is nothing to lift.
  query(root, "[data-gym-controls]").hidden = true;

  const player = createPlayer(query(root, "[data-details]"));
  player.range.addEventListener("input", () => player.setLevel(player.range.valueAsNumber));
}
