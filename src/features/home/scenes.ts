import type { Clause } from "@/config/navigation";
import type { Drafts } from "@/lib/motion/route";

/** `endX` is where the way ends, as a share of the width. */
export type Way = Drafts | ((endX: number) => Drafts);

type SceneSettings = {
  /** How many percent of the window's height one scrolls through it. A thumb covers less ground than a wheel. */
  track: { wide: number; narrow: number };
  /** Where the links at the end of the page lead: the moment right before something happens. */
  entrance: number;
  /**
   * The way the dot takes to get here from the scene before, drawn by hand for a
   * clear page. `findRoute` picks one of the drafts and bends it around the
   * words that are really there. On narrow screens the words fill the width, and
   * the margin on the right is the way down.
   */
  way: { wide: Way; narrow: Way };
};

/** Everything the journey has to know about a scene besides its component and its script. */
export const SCENES: Record<Clause, SceneSettings> = {
  // Loops like the tail of a signature.
  writing: {
    track: { wide: 250, narrow: 210 },
    entrance: 0.05,
    way: {
      wide: [
        [0.1, 1.15, -0.1, -1.0],
        [0.04, 1.05, -0.14, -0.95],
        [-0.02, 0.8, -0.1, -0.8],
        // Between the headline and the lines beside it, where both are close.
        [0.1, 0.12, 0.62, 0.35, 0, 0.16, 0, -0.35],
      ],
      // Down the margin, then across through the gap above the code.
      narrow: [
        [0.05, 0.4, 0.5, 0.9, -0.3, 0, 0, -0.05],
        [0.05, 0.4, 0.5, 0.84, -0.3, 0, 0, -0.06],
        [0.05, 0.4, 0.5, 0.78, -0.3, 0.01, 0, -0.08],
        // Above a headline of two lines, then down the other margin.
        [0.05, 0.3, 0.4, 0.62, -0.3, 0, -0.03, -0.14],
      ],
    },
  },
  training: {
    track: { wide: 240, narrow: 205 },
    entrance: 0.46,
    way: {
      wide: [[-0.05, 0.45, 0, -0.5]],
      narrow: [
        [-0.05, 0.2, 0.5, 0.5, 0.1, 0.12, 0, -0.25],
        [0.05, 0.2, 0.93, 0.5, 0, 0.16, 0, -0.25],
        // Across right below the code, then down the margin.
        [0, 0.07, 0.94, 0.28, 0, 0.16, 0, -0.25],
        [0, 0.07, 0.94, 0.4, 0, 0.2, 0, -0.2],
      ],
    },
  },
  listening: {
    track: { wide: 185, narrow: 165 },
    entrance: 0.05,
    way: {
      // Over the edge of the platform and down.
      wide: [[0.01, 0.1, 0.95, 0.5, -0.005, 0.12, 0.02, -0.14]],
      narrow: [[0.02, 0.1, 0.95, 0.5, 0, 0.16, 0.01, -0.15]],
    },
  },
  fussing: {
    track: { wide: 335, narrow: 290 },
    entrance: 0.02,
    way: {
      // Between the columns, and into the slider from its side.
      wide: (endX) => [
        [0.02, 0.25, endX - 0.031, 0.8, 0, 0.12, -0.03, 0.02],
        [0.02, 0.25, endX - 0.031, 0.7, 0, 0.14, -0.03, -0.02],
        [0.04, 0.2, endX - 0.07, 0.7, 0, 0.14, -0.045, 0.02],
      ],
      // Down the margin, then along the slider to its start.
      narrow: [
        [0.3, 0.06, 0.94, 0.5, 0, 0.2, 0.7, 0],
        [0.3, 0.06, 0.94, 0.7, 0, 0.14, 0.8, 0],
        [0.3, 0.06, 0.94, 0.85, 0, 0.08, 0.7, 0.01],
      ],
    },
  },
};
