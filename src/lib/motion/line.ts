import { gsap } from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";

import { lerp } from "./math";

const SVG_NS = "http://www.w3.org/2000/svg";
const SAMPLES = 160;

/** A line on the page that the dot draws as it moves along. Positions on it are shares, from 0 to 1. */
export function createLine(thread: SVGSVGElement) {
  gsap.registerPlugin(DrawSVGPlugin);
  const path = document.createElementNS(SVG_NS, "path");
  thread.append(path);

  let d = "";
  let length = 0;
  /** Asking the browser for a point is slow, so this happens once and not in every frame. */
  let points: { x: number; y: number }[] = [];

  return {
    get d() {
      return d;
    },
    get length() {
      return length;
    },

    lay(next: string) {
      d = next;
      path.setAttribute("d", d);
      length = path.getTotalLength();
      points = Array.from({ length: SAMPLES + 1 }, (_, i) => {
        const { x, y } = path.getPointAtLength((length * i) / SAMPLES);
        return { x, y };
      });
    },

    pointAt(share: number) {
      const position = share * SAMPLES;
      const index = Math.min(Math.floor(position), SAMPLES - 1);
      const [from, to] = [points[index], points[index + 1]];
      return {
        x: lerp(from.x, to.x, position - index),
        y: lerp(from.y, to.y, position - index),
      };
    },

    /** Shows the part of it between two shares. */
    draw(tail: number, head: number, isVisible: boolean) {
      gsap.set(path, {
        drawSVG: `${tail * 100}% ${head * 100}%`,
        autoAlpha: isVisible ? 0.85 : 0,
      });
    },
  };
}

export type Line = ReturnType<typeof createLine>;
