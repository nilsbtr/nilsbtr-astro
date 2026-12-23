import { gsap } from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";

import { query } from "@/lib/motion/math";

import { type Loupe } from "./loupe";

gsap.registerPlugin(DrawSVGPlugin);

const NS = "http://www.w3.org/2000/svg";

type Box = { x: number; y: number; width: number; height: number };

/**
 * Construction lines, the way a designer would sketch them over a layout. Each
 * detail keeps its own on screen while it is the latest one, so it shows what
 * the caption says. The first three are too small to see from here; for those
 * a loupe opens over the player.
 */
export function createGuides(player: HTMLElement, loupe: Loupe) {
  const svg = query<SVGSVGElement>(player.parentElement!, ":scope > [data-guides]");
  let playing: gsap.core.Timeline | null = null;
  let drawn: SVGElement[] = [];

  const line = (d: string) => {
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", d);
    return path;
  };
  const block = ({ x, y, width, height }: Box) => {
    const rect = document.createElementNS(NS, "rect");
    for (const [name, value] of Object.entries({ x, y, width, height })) {
      rect.setAttribute(name, String(Math.max(0, value)));
    }
    return rect;
  };

  function measure() {
    const origin = svg.getBoundingClientRect();
    const box = (target: { getBoundingClientRect(): DOMRect }): Box => {
      const { left, top, width, height } = target.getBoundingClientRect();
      return { x: left - origin.left, y: top - origin.top, width, height };
    };
    const part = (selector: string) => query<HTMLElement>(player, selector);
    const text = (element: HTMLElement) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return box(range);
    };
    const time = part("[data-elapsed]");
    const digits = Array.from(time.children, (digit) => box(digit));
    const radiusOf = (element: Element) =>
      parseFloat(getComputedStyle(element).borderTopLeftRadius);

    return {
      card: box(player),
      cover: box(part("[data-cover]")),
      cardRadius: radiusOf(player),
      coverRadius: radiusOf(part("[data-cover]")),
      play: box(part("[data-play]")),
      title: text(part("[data-title]")),
      artist: text(part("[data-artist]")),
      bar: box(part("[data-bar]")),
      digits,
      time: box(time),
    };
  }

  /** What to draw for a level, and what the loupe looks at. */
  function sketch(level: number): { elements: SVGElement[]; target?: { x: number; y: number } } {
    const { card, cover, cardRadius, coverRadius, play, bar, digits, time, ...text } = measure();
    switch (level) {
      case 1: {
        const x = card.x + cardRadius;
        const y = card.y + cardRadius;
        const arc = (r: number) =>
          `M${x - r} ${y + 16}V${y}A${r} ${r} 0 0 1 ${x} ${y - r}H${x + 16}`;
        const out = cardRadius * 0.7071;
        return {
          elements: [
            line(arc(cardRadius)),
            // The cover's own corner, wherever it really is.
            line(
              `M${cover.x} ${y + 16}V${cover.y + coverRadius}A${coverRadius} ${coverRadius} 0 0 1 ${cover.x + coverRadius} ${cover.y}H${x + 16}`
            ),
            line(`M${x} ${y}L${x - out} ${y - out}`),
            line(`M${x - 4} ${y}H${x + 4}M${x} ${y - 4}V${y + 4}`),
          ],
          target: { x: x - cardRadius * 0.3, y: y - cardRadius * 0.3 },
        };
      }
      case 2: {
        const x = play.x + play.width / 2;
        const y = play.y + play.height / 2;
        const r = play.width / 2;
        const across = (from: number, to: number) =>
          `M${x} ${y + from}V${y + to}M${x + from} ${y}H${x + to}`;
        // On the button itself the lines need its opposite color to be seen.
        const inside = line(across(-r, r));
        inside.classList.add("on-button");
        return {
          elements: [inside, line(`${across(-r - 7, -r)}${across(r, r + 7)}`)],
          target: { x, y },
        };
      }
      case 3: {
        const top = time.y + time.height * 0.1;
        const bottom = time.y + time.height * 0.92;
        // A bracket under each digit, all of them the same.
        return {
          elements: digits.map(({ x, width }) =>
            line(`M${x + 0.6} ${bottom}v3.5H${x + width - 0.6}v-3.5`)
          ),
          target: { x: time.x + time.width / 2, y: (top + bottom) / 2 + time.height * 0.2 },
        };
      }
      case 4: {
        // How tall each line is: what matters is larger.
        const x = text.title.x - 9;
        return {
          elements: [text.title, text.artist].map(({ y, height }) =>
            line(`M${x + 4} ${y + height * 0.14}h-4V${y + height * 0.86}h4`)
          ),
        };
      }
      case 5: {
        const gap = cover.x - card.x;
        const row = { y: cover.y, width: gap, height: cover.height };
        const width = card.width - gap * 2;
        const under = cover.y + cover.height;
        const end = time.y + time.height;
        return {
          elements: [
            block({ ...row, x: card.x }),
            block({ ...row, x: cover.x + cover.width }),
            block({ ...row, x: play.x - gap }),
            block({ ...row, x: play.x + play.width }),
            block({ x: cover.x, y: card.y, width, height: gap }),
            block({ x: cover.x, y: under, width, height: bar.y - under }),
            block({ x: cover.x, y: end, width, height: card.y + card.height - end }),
          ],
        };
      }
      case 6: {
        const middle = play.y + play.height / 2;
        const r = play.width / 2 + 7;
        return {
          elements: [
            line(`M${bar.x} ${bar.y + bar.height + 6}H${bar.x + bar.width}`),
            line(`M${play.x + play.width / 2} ${middle - r}a${r} ${r} 0 1 1 -0.01 0`),
          ],
        };
      }
      default:
        return { elements: [] };
    }
  }

  function clear() {
    playing?.kill();
    const leaving = drawn;
    drawn = [];
    if (leaving.length) {
      gsap.to(leaving, {
        opacity: 0,
        duration: 0.15,
        overwrite: true,
        onComplete: () => leaving.forEach((element) => element.remove()),
      });
    }
  }

  return {
    clear() {
      clear();
      loupe.close();
    },

    /** Puts the player into the state of a level and marks what is new about it. */
    show(level: number) {
      const previous = player.dataset.level ?? "0";
      clear();

      // Read the final layout with transitions off, then go back and let them run.
      player.classList.add("is-measuring");
      player.dataset.level = String(level);
      const { elements, target } = sketch(level);
      player.dataset.level = previous;
      void player.offsetWidth;
      player.classList.remove("is-measuring");
      player.dataset.level = String(level);

      // The digits get to twitch a little before they stop doing it.
      const wait = level === 3 ? 0.45 : 0.14;
      if (target) loupe.lookAt(target, level, wait);
      else loupe.close();
      if (!elements.length) return;

      drawn = elements;
      (target ? loupe.guides : svg).append(...elements);
      // Not before the detail is in place.
      const delay = target ? wait + 0.08 : level === 5 ? 0.28 : 0.1;
      playing = gsap.timeline({ delay });
      if (elements[0].tagName === "path") {
        playing.from(elements, {
          drawSVG: "50% 50%",
          duration: 0.28,
          stagger: 0.03,
          ease: "power3.out",
        });
      } else {
        playing.from(elements, { opacity: 0, duration: 0.25, stagger: 0.04 });
      }
    },
  };
}
