import { splitText } from "animejs/text";

import { type Pose, between, boxWithin, clamp, lerp, query } from "@/lib/motion/math";
import { type Spring, step } from "@/lib/spring";

import { requestDraw } from "./frame";
import type { Scene } from "./scene";
import { playString, setStringsAudible } from "./sound";

type GuitarString = {
  element: SVGGElement;
  paths: SVGPathElement[];
  /** Its name at the edge, which lights up along with it. */
  note: HTMLElement;
  y: number;
  /** Where along the string it is held or was let go. */
  at: number;
  /** The string as a whole, and its first overtone, which swings twice as fast. */
  body: Spring;
  overtone: Spring;
  /** 1 while it is held, a sharp corner; 0 once it swings freely. */
  corner: number;
  /** How much of the dot's color it still carries. */
  warmth: number;
  /** The side of the string the dot is on, and whether it is leaning into it. */
  side: number;
  isHeld: boolean;
};

/** Simulated in small steps, so the springs behave the same at any frame rate. */
const STEP = 1 / 480;
const POINTS = 40;
/** Characters of the headline that reach below its baseline. */
const HANGING = ["g", ","];
/** A tap this close to a string plucks it. */
const TAP_REACH = 30;

/** The first string is reached at this progress, the last one is behind at the other. */
const ENTER = 0.08;
const LEAVE = 0.95;
/** Share of the way from string to string that is spent leaning on one. */
const LEAN = 0.6;

/**
 * The dot falls through six strings. Each one gives until it can't, then snaps
 * back and rings. A pointer plucks them too. They move with the spring shown in
 * the code above, and the headline, which sits on the first one, moves along.
 */
export function createMusicScene(stage: HTMLElement): Scene {
  const area = query(stage, "[data-strings]");
  const button = query<HTMLButtonElement>(stage, "[data-sound]");
  const elements = Array.from(area.querySelectorAll<SVGGElement>("[data-string]"));
  const notes = Array.from(area.querySelectorAll<HTMLElement>("[data-note]"));
  const { chars } = splitText(query(stage, "[data-on-string]"), { chars: true });

  let box = { x: 0, y: 0, width: 0, height: 0 };
  let strings: GuitarString[] = [];
  let letters: { element: HTMLElement; x: number }[] = [];
  /** Where a string is drawn, from left to right. The first has gaps for the letters that hang into it. */
  let grids: { x: number; isAfterGap: boolean }[][] = [];
  let maxPull = 40;
  /** From string to string. */
  let gap = 80;
  let isNarrow = false;
  let pointer: { x: number; y: number; time: number } | null = null;
  /** The jolt when a string lets go of the dot, to one side and then the other. */
  const kick = { value: 0 };
  let drawnAt = 0;

  /** How far a string is from rest at `x`. */
  function bendAt(string: GuitarString, x: number) {
    const { width } = box;
    const pulled = x < string.at ? x / string.at : (width - x) / (width - string.at);
    const swinging = Math.sin((x / width) * Math.PI);
    return (
      string.body.value * lerp(swinging, pulled, string.corner) +
      string.overtone.value * Math.sin((x / width) * Math.PI * 2)
    );
  }

  function draw(string: GuitarString) {
    const point = (x: number) => `${x.toFixed(1)} ${(string.y + bendAt(string, x)).toFixed(2)}`;
    let d = `M0 ${string.y}`;
    let before = 0;
    for (const { x, isAfterGap } of string === strings[0] ? grids[0] : grids[1]) {
      // A held string has a corner; give it a point of its own.
      const isCornerBetween = string.at > before && string.at < x;
      if (string.corner > 0.3 && isCornerBetween && !isAfterGap) d += `L${point(string.at)}`;
      d += `${isAfterGap ? "M" : "L"}${point(x)}`;
      before = x;
    }
    for (const path of string.paths) path.setAttribute("d", d);
    const warmth = Math.min(string.warmth, 1).toFixed(2);
    string.element.style.setProperty("--warmth", warmth);
    string.note.style.setProperty("--warmth", warmth);

    if (string === strings[0]) {
      for (const { element, x } of letters) {
        const bend = bendAt(string, x) * 0.9;
        element.style.transform = Math.abs(bend) < 0.05 ? "" : `translateY(${bend.toFixed(2)}px)`;
      }
    }
  }

  function release(index: number, at: number, pull: number, strength: number) {
    const string = strings[index];
    string.at = clamp(at, box.width * 0.06, box.width * 0.94);
    string.body.value = pull;
    string.body.velocity = 0;
    // Plucked off center it rings brighter.
    string.overtone.value = pull * 0.4 * Math.cos((string.at / box.width) * Math.PI);
    string.overtone.velocity = 0;
    string.corner = 1;
    // Above 1 it stays at the full color for a moment.
    string.warmth = 1.25;
    string.isHeld = false;
    playString(index, strength);
    requestDraw();
  }

  const pullOf = (index: number) => maxPull * (1 - index * 0.07);

  /** The dot leans on a string, takes it along, and loses it. */
  function lean(x: number, y: number, r: number) {
    strings.forEach((string, index) => {
      const reach = r * 0.7;
      const depth = (y - string.y) * -string.side + reach;
      if (depth <= 0) {
        if (string.isHeld) release(index, x, string.body.value, 0.3);
        return;
      }

      const limit = pullOf(index);
      if (depth >= limit) {
        release(index, x, limit * -string.side, 0.8);
        string.side = -string.side;
        kick.value = index % 2 ? 1 : -1;
        return;
      }
      string.isHeld = true;
      string.at = clamp(x, box.width * 0.06, box.width * 0.94);
      string.corner = 1;
      string.body.value = depth * -string.side;
      string.body.velocity = 0;
      string.overtone.value = string.overtone.velocity = 0;
      // The tighter, the warmer.
      string.warmth = Math.max(string.warmth, (depth / limit) * 0.8);
      draw(string);
    });
  }

  const locate = (event: PointerEvent) => {
    const bounds = area.getBoundingClientRect();
    return {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
      time: event.timeStamp,
    };
  };

  // On the whole stage, so a string at the edge notices where the pointer came from.
  stage.addEventListener("pointermove", (event) => {
    // A finger on its way across is scrolling.
    if (event.pointerType === "touch") return;
    const next = locate(event);
    if (pointer) {
      const from = pointer;
      const speed = Math.abs(next.y - from.y) / Math.max(next.time - from.time, 1);
      const strength = clamp(0.35 + speed * 0.5);
      strings.forEach((string, index) => {
        if (from.y < string.y === next.y < string.y) return;
        const direction = Math.sign(next.y - from.y);
        release(index, next.x, direction * strength * pullOf(index), strength);
      });
    }
    pointer = next;
  });
  /** Where a finger or button went down, until it turns out to be a scroll. */
  let press: { x: number; y: number } | null = null;
  area.addEventListener("pointerdown", (event) => (press = locate(event)));
  area.addEventListener("pointerup", (event) => {
    if (!press) return;
    const { x, y } = locate(event);
    const isTap = Math.hypot(x - press.x, y - press.y) < 8;
    press = null;
    const nearest = strings.reduce((best, string, index) => {
      return Math.abs(string.y - y) < Math.abs(strings[best].y - y) ? index : best;
    }, 0);
    if (isTap && Math.abs(strings[nearest].y - y) <= TAP_REACH) {
      release(nearest, x, pullOf(nearest) * 0.85, 0.8);
    }
  });
  for (const type of ["pointerleave", "pointercancel"] as const) {
    stage.addEventListener(type, () => (pointer = press = null));
  }

  // While the strings are what one looks at, the number keys play them.
  document.addEventListener("keydown", (event) => {
    const index = Number(event.key) - 1;
    if (!strings[index] || event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if ((event.target as Element).closest?.("input, textarea, select")) return;
    const { top, bottom } = stage.getBoundingClientRect();
    const middle = window.innerHeight / 2;
    if (top > middle || bottom < middle) return;
    release(index, box.width * 0.4, pullOf(index) * 0.85, 0.8);
  });

  button.hidden = !("AudioContext" in window);
  button.addEventListener("click", async () => {
    const on = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(on));
    button.textContent = on ? "Turn sound off" : "Turn sound on";
    await setStringsAudible(on);
    if (!on) return;
    strings.forEach((_, index) => {
      setTimeout(() => release(index, box.width * 0.4, pullOf(index) * 0.8, 0.7), 120 + index * 70);
    });
  });

  /**
   * Down through the strings: slowly while one resists, then all at once to
   * the next.
   */
  function heightAt(progress: number, r: number) {
    const contact = (index: number) => strings[index].y - r * 0.7;
    if (progress <= ENTER) {
      return lerp(contact(0) - maxPull * 1.6, contact(0), between(progress, 0, ENTER) ** 2);
    }
    const share = between(progress, ENTER, LEAVE) * strings.length;
    const index = Math.min(Math.floor(share), strings.length - 1);
    const t = share - index;
    const held = contact(index) + pullOf(index) * 0.98;
    if (t <= LEAN) return lerp(contact(index), held, 1 - (1 - t / LEAN) ** 2);

    const isLast = index === strings.length - 1;
    const below = isLast ? held + maxPull : contact(index + 1);
    const y = lerp(held, below, between(t, LEAN, 1) ** 2);
    return isLast ? y + between(progress, LEAVE, 1) * maxPull * 1.5 : y;
  }

  function pose(progress: number): Pose {
    const r = clamp(Math.min(box.width * 0.016, gap * 0.36), 9, 24);
    // It comes down beside the headline, not through it.
    const start = isNarrow ? 0.85 : 0.91;
    const x = start - 0.5 * progress + Math.sin(progress * Math.PI * 2.5) * 0.06;
    return {
      x: box.x + box.width * x + kick.value * 14,
      y: box.y + heightAt(progress, r),
      r,
      squash: Math.abs(kick.value) * 0.18,
    };
  }

  return {
    measure() {
      box = boxWithin(area, stage);
      // A phone may hide its toolbars while they are still swinging.
      for (const element of chars) element.style.transform = "";
      // Never as far as the next string.
      gap = box.height / (elements.length - 1);
      maxPull = Math.min(clamp(box.width * 0.045, 26, 68), gap * 0.85);
      isNarrow = box.width < 640;
      const boxes = chars.map((element) => ({ element, ...boxWithin(element, stage) }));
      const lastLine = Math.max(...boxes.map(({ y }) => y));
      const standing = boxes.filter(({ y }) => y > lastLine - 4);
      letters = standing.map(({ element, x, width }) => ({ element, x: x + width / 2 - box.x }));

      const even = Array.from({ length: POINTS }, (_, i) => (box.width * (i + 1)) / POINTS);
      const gaps = standing
        .filter(({ element }) => HANGING.includes(element.textContent ?? ""))
        .map(({ x, width, height }) => {
          const room = height * 0.05;
          return { from: x - box.x - room, to: x - box.x + width + room };
        });
      const isClear = (x: number) => gaps.every(({ from, to }) => x < from || x > to);
      grids = [
        [
          ...even.filter(isClear).map((x) => ({ x, isAfterGap: false })),
          ...gaps.flatMap(({ from, to }) => [
            { x: from, isAfterGap: false },
            { x: to, isAfterGap: true },
          ]),
        ].toSorted((a, b) => a.x - b.x),
        even.map((x) => ({ x, isAfterGap: false })),
      ];
      strings = elements.map((element, index) => {
        // Thinner strings are quicker, like the real ones.
        const pitch = 6.2 + index * 1.3;
        const string: GuitarString = {
          element,
          paths: Array.from(element.querySelectorAll("path")),
          note: notes[index],
          y: (box.height * index) / (elements.length - 1),
          at: box.width / 2,
          body: {
            value: 0,
            velocity: 0,
            tension: (2 * Math.PI * pitch) ** 2,
            friction: 3 + index * 0.25,
          },
          overtone: {
            value: 0,
            velocity: 0,
            tension: (4 * Math.PI * pitch) ** 2,
            friction: 7 + index * 0.4,
          },
          corner: 0,
          warmth: 0,
          side: -1,
          isHeld: false,
        };
        draw(string);
        return string;
      });
      // Measured halfway through, the dot is already past some of them.
      const y = pose(drawnAt).y - box.y;
      for (const string of strings) string.side = y > string.y ? 1 : -1;
    },

    update(progress) {
      const { x, y, r } = pose(progress);
      // After a jump, e.g. by a link, the dot is simply past them. No strumming.
      if (Math.abs(progress - drawnAt) > 0.18) {
        for (const string of strings) {
          string.side = y - box.y > string.y ? 1 : -1;
          string.isHeld = false;
        }
      }
      drawnAt = progress;
      lean(x - box.x, y - box.y, r);
    },

    pose,

    // It lies on a string or has fallen past the last one, but never stops in between.
    rest(progress) {
      if (progress < ENTER) return progress < ENTER / 2 ? 0 : ENTER + 0.01;
      const share = between(progress, ENTER, LEAVE) * strings.length;
      if (share - Math.floor(share) <= LEAN) return progress;
      const next = Math.ceil(share);
      return next === strings.length ? 1 : lerp(ENTER, LEAVE, (next + 0.12) / strings.length);
    },

    tick(seconds) {
      kick.value = Math.abs(kick.value) < 0.01 ? 0 : kick.value * Math.exp(-seconds * 9);
      let isMoving = kick.value !== 0;

      const steps = Math.min(Math.round(seconds / STEP), 40);
      for (const string of strings) {
        const { body, overtone, isHeld } = string;
        if (isHeld) continue;
        const energy = Math.abs(body.value) + Math.abs(body.velocity) / 40;
        if (energy < 0.06 && string.warmth < 0.01) {
          if (body.value !== 0) {
            body.value = body.velocity = overtone.value = overtone.velocity = 0;
            string.corner = string.warmth = 0;
            draw(string);
          }
          continue;
        }
        for (let i = 0; i < steps; i++) {
          step(body, 0, STEP);
          step(overtone, 0, STEP);
        }
        // The corner of the pull rounds off into a swing, and the color fades.
        string.corner *= Math.exp(-seconds * 16);
        string.warmth *= Math.exp(-seconds * 2.6);
        draw(string);
        isMoving = true;
      }
      return isMoving;
    },
  };
}
