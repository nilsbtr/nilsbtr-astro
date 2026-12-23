import { gsap } from "gsap";

import { type Pose, between, clamp, lerp, query } from "@/lib/motion/math";

import { BAR, FLOOR_Y, WIDTH } from "../barbell";
import { requestDraw } from "./frame";
import { isLaidOut } from "./layout";
import type { Scene } from "./scene";
import { nearest } from "./steps";

const DOT_RADIUS = 25;
/** When the plates set off. Before each one, everything stands still for a moment. */
const PLATES = [0.1, 0.25];
const GRIP = 0.4;
const BUCKLE = 0.88;
/** On phones the bar is shortened by this much on each side, so the plates stay large. */
const PHONE_INSET = 215;

/**
 * The dot does the lifting. It drops to the floor under the bar, more plates
 * slide on, the word gets as heavy as the bar, and then it pushes from below:
 * the middle goes first and the loaded ends follow.
 */
export function createGymScene(stage: HTMLElement): Scene {
  const svg = query<SVGSVGElement>(stage, "[data-barbell]");
  const bar = query<SVGPathElement>(stage, "[data-bar]");
  const leg = query<SVGPathElement>(stage, "[data-leg]");
  const floor = query<SVGLineElement>(stage, "[data-floor]");
  const word = query(stage, "[data-load]");
  const button = query<HTMLButtonElement>(stage, "[data-rep]");
  const count = query(stage, "[data-reps]");
  const parts = (selector: string) =>
    Array.from(stage.querySelectorAll<SVGElement>(selector), (element) => ({
      element,
      side: Number(element.dataset.side),
      index: Number(element.dataset.index),
      x: Number(element.dataset.x),
    }));
  const plates = parts("[data-plate]");
  const collars = parts("[data-collar]");

  const state = {
    /** Offsets of the bar from rest; negative is up. */
    center: 0,
    ends: 0,
    plate1: 1,
    plate2: 1,
    /** From an easy start to a full bar. */
    load: 0,
    /** The dot: height above the floor, hold on the bar, and how it is pressed. */
    fall: 0,
    hop: 0,
    grip: 0,
    squash: 0,
    size: 1,
    slip: 0,
    /** How far the leg it stands on has given way. */
    buckle: 0,
    shake: 0,
  };
  /** What the button adds on top. */
  const rep = { center: 0, ends: 0, grip: 0, squash: 0 };
  let reps = 0;

  const timeline = gsap
    .timeline({ paused: true, defaults: { ease: "none" } })
    .to(state, { fall: 1, duration: 0.06, ease: "power2.in" }, 0)
    .to(state, { squash: 0.3, duration: 0.012, ease: "power2.out" }, 0.06)
    .to(state, { squash: 0, duration: 0.03, ease: "power2.out" }, 0.072)
    .to(state, { hop: 1, duration: 0.018, ease: "power2.out" }, 0.066)
    .to(state, { hop: 0, duration: 0.016, ease: "power2.in" }, 0.084);

  // One pair holds the bar up already. Every other one knocks it and shakes the floor.
  [1, 2].forEach((index) => {
    const at = PLATES[index - 1];
    const hit = at + 0.105;
    timeline
      .to(state, { [`plate${index}`]: 0, duration: 0.105, ease: "power3.in" }, at)
      .to(state, { load: index / 2, duration: 0.06, ease: "power2.out" }, hit)
      .to(state, { shake: 1, duration: 0.008 }, hit)
      .to(state, { shake: -0.7, duration: 0.01 }, hit + 0.008)
      .to(state, { shake: 0, duration: 0.016, ease: "power2.out" }, hit + 0.018)
      .to(state, { center: 9, duration: 0.012, ease: "power2.out" }, hit)
      .to(state, { center: 0, duration: 0.04, ease: "back.out(5)" }, hit + 0.012)
      .to(state, { hop: 0.7 - index * 0.15, duration: 0.02, ease: "power2.out" }, hit + 0.004)
      .to(state, { hop: 0, duration: 0.02, ease: "power2.in" }, hit + 0.024);
  });

  timeline
    // It gets under the bar and braces.
    .to(state, { grip: 1, duration: 0.05, ease: "power2.out" }, GRIP)
    .to(state, { squash: 0.26, size: 1.25, duration: 0.05, ease: "power2.inOut" }, 0.43)
    .to(state, { center: -16, duration: 0.05, ease: "power2.inOut" }, 0.45)
    // The middle gives first, the ends hang on to the floor.
    .to(state, { center: -96, duration: 0.11, ease: "power2.in" }, 0.5)
    .to(state, { ends: -7, duration: 0.09, ease: "power1.out" }, 0.5)
    .to(state, { center: -186, duration: 0.15, ease: "power2.out" }, 0.61)
    .to(state, { ends: -128, duration: 0.18, ease: "power1.inOut" }, 0.58)
    .to(state, { squash: 0.08, duration: 0.15, ease: "power2.out" }, 0.61)
    // Held for a moment, then the leg buckles and snaps, and everything comes down at once.
    .to(state, { buckle: 1, duration: 0.035, ease: "power2.in" }, BUCKLE)
    .to(state, { center: -170, duration: 0.035, ease: "power2.in" }, BUCKLE)
    .to(state, { slip: 1, grip: 0, size: 1, squash: 0, duration: 0.055, ease: "power2.in" }, 0.915)
    .to(state, { center: 14, ends: 0, duration: 0.055, ease: "power2.in" }, 0.915)
    .to(state, { shake: 1.4, duration: 0.006 }, 0.97)
    .to(state, { shake: 0, duration: 0.02, ease: "power2.out" }, 0.976)
    .to(state, { center: 0, duration: 0.03, ease: "back.out(6)" }, 0.97);

  let view = { x: 0, y: 0, scale: 1, width: 0, height: 0 };
  let inset = 0;
  let crop = 0;
  let edge = { x: 0, y: 0 };
  let at = 0;
  let clock = 0;
  let tremble = 0;
  let load = -1;

  const heightAt = (x: number) => {
    const start = BAR.start + inset;
    const t = (x - start) / (WIDTH - 2 * start);
    // A tall window has room for a higher lift, a low one hardly any.
    const lift = inset ? 1.35 : crop ? 0.5 : 1;
    const center = (state.center + rep.center) * lift + tremble;
    const ends = (state.ends + rep.ends) * lift;
    return BAR.y + ends + (center - ends) * 4 * t * (1 - t);
  };

  /** The dot in the drawing's own units. */
  function dot() {
    const r = Math.max(DOT_RADIUS * view.scale, 11) / view.scale;
    const radius = r * state.size;
    const press = Math.max(state.squash, rep.squash);
    const onFloor = FLOOR_Y - radius * (1 - press) - state.hop * 26;
    const atBar = heightAt(WIDTH / 2) + BAR.thickness / 2 + radius * (1 - press);
    const grip = Math.max(state.grip, rep.grip);
    const start = BAR.y - 190;
    return {
      radius,
      press,
      grip,
      y: lerp(lerp(start, onFloor, state.fall), atBar, grip),
    };
  }

  function draw() {
    const start = BAR.start + inset;
    const ends = heightAt(start);
    const center = heightAt(WIDTH / 2);
    bar.setAttribute(
      "d",
      `M${start} ${ends} Q${WIDTH / 2} ${2 * center - ends} ${WIDTH - start} ${ends}`
    );

    // Out of the window, however small the drawing is in it.
    const beyond = view.scale ? view.width / view.scale / 2 : 0;
    // Everything on the bar tilts with it.
    const tilt = (x: number) => {
      const slope = Math.atan2(heightAt(x + 8) - heightAt(x - 8), 16);
      return (slope * 180) / Math.PI;
    };
    for (const { element, side, index, x } of plates) {
      // Where it sits on the bar, which is shorter on phones than in the drawing.
      const position = x - side * inset;
      const waiting = index === 0 ? 0 : state[`plate${index as 1 | 2}`];
      const away = waiting * side * Math.max(760 - inset, beyond) - side * inset;
      element.setAttribute(
        "transform",
        `translate(${away} ${heightAt(position) - BAR.y}) rotate(${tilt(position)} ${x} ${BAR.y})`
      );
    }
    for (const { element, side, x } of collars) {
      const position = x - side * inset;
      element.setAttribute(
        "transform",
        `translate(${-side * inset} ${heightAt(position) - BAR.y}) rotate(${tilt(position)} ${x} ${BAR.y})`
      );
    }

    // The leg thickens with the height it has to hold, and bows when the bar trembles.
    const { y, radius, grip } = dot();
    // Once it has snapped, what is left of it springs back to the floor.
    const isSnapped = state.slip > 0;
    const recoil = clamp(1 - state.slip * 2.8);
    const reach = isSnapped ? recoil : clamp((grip - 0.4) / 0.4);
    const isPushing = reach > 0 && (isSnapped || y < FLOOR_Y - radius * 1.6);
    leg.style.visibility = isPushing ? "visible" : "hidden";
    if (isPushing) {
      const top = lerp(FLOOR_Y, y + radius * 0.7, reach);
      const whip = isSnapped ? Math.cos(state.slip * Math.PI * 3.5) * recoil : 1;
      const bow = tremble * 6 + state.buckle * 120 * whip;
      leg.setAttribute(
        "d",
        `M${WIDTH / 2} ${FLOOR_Y}Q${WIDTH / 2 + bow} ${(FLOOR_Y + top) / 2} ${WIDTH / 2} ${top}`
      );
      const height = clamp((FLOOR_Y - top) / (FLOOR_Y - BAR.y + 150));
      leg.style.strokeWidth = String(lerp(4, 10, height) * clamp(view.scale, 0.65, 1));
    }

    svg.style.transform = `translateY(${state.shake * 3}px)`;
    floor.style.opacity = String(1 - Math.abs(state.shake) * 0.4);

    if (load !== state.load) {
      load = state.load;
      word.style.fontWeight = String(Math.round(lerp(560, 900, load)));
      word.style.fontStretch = `${lerp(112, 125, load).toFixed(1)}%`;
    }
  }

  button.addEventListener("click", () => {
    reps += 1;
    const remark = new Map([
      [5, "That's a set."],
      [10, "Take a break."],
    ]).get(reps);
    count.textContent = `${reps} ${reps === 1 ? "rep" : "reps"} done. ${remark ?? "Go on."}`;
    const isUp = state.grip > 0.5;
    gsap
      .timeline({ onUpdate: () => (draw(), requestDraw()), defaults: { overwrite: "auto" } })
      .to(rep, { grip: 1, duration: isUp ? 0 : 0.16, ease: "power2.out" })
      .to(rep, { squash: 0.3, center: isUp ? 70 : -6, duration: 0.24, ease: "power2.inOut" })
      .to(rep, { ends: isUp ? 56 : 0, duration: 0.26, ease: "power2.inOut" }, "<0.04")
      .to(rep, { center: isUp ? -34 : -150, squash: 0.05, duration: 0.42, ease: "power3.out" })
      .to(rep, { ends: isUp ? -30 : -104, duration: 0.42, ease: "back.out(2.4)" }, "<0.09")
      .to(rep, { center: 0, ends: 0, duration: 0.5, ease: isUp ? "power2.inOut" : "bounce.out" })
      .to(rep, { grip: 0, squash: 0, duration: 0.2, ease: "power2.in" }, isUp ? ">" : "<0.05");
  });

  return {
    measure() {
      const isLow = isLaidOut("low");
      inset = stage.offsetWidth < 700 && !isLow ? PHONE_INSET : 0;
      const cut = inset ? inset + 20 : 0;
      // On phones held sideways the space above the bar is better spent on its size.
      crop = isLow ? 96 : 0;
      const height = FLOOR_Y + 1 - crop;
      svg.setAttribute("viewBox", `${cut} ${crop} ${WIDTH - 2 * cut} ${height}`);

      svg.style.transform = "";
      const box = svg.getBoundingClientRect();
      const origin = stage.getBoundingClientRect();
      const scale = Math.min(box.width / (WIDTH - 2 * cut), box.height / height);
      view = {
        x: box.left - origin.left + box.width / 2 - (WIDTH / 2) * scale,
        // The drawing stands on the lower edge of its box.
        y: box.bottom - origin.top - (FLOOR_Y + 1) * scale,
        scale,
        width: stage.offsetWidth,
        height: stage.offsetHeight,
      };
      load = -1;

      // The floor is a platform as wide as the text; at its edge the dot rolls off.
      const gutter = parseFloat(getComputedStyle(stage).paddingLeft);
      edge = { x: stage.offsetWidth - gutter, y: view.y + FLOOR_Y * scale };
      floor.setAttribute("x1", String((gutter - view.x) / scale));
      floor.setAttribute("x2", String((edge.x - view.x) / scale));
      draw();
    },

    get edge() {
      return edge;
    },

    update(progress) {
      at = progress;
      timeline.progress(progress);
      draw();
    },

    rest(progress) {
      if (progress < GRIP) return nearest(progress, [0, ...PLATES, GRIP]);
      if (progress < BUCKLE) return progress;
      // Nothing hangs in the air: it either still holds or has come down.
      return progress < BUCKLE + 0.02 ? BUCKLE : 1;
    },

    pose(progress): Pose {
      timeline.progress(progress);
      const { y, radius, press } = dot();
      return {
        x: view.x + (WIDTH / 2) * view.scale + state.slip * (1 - rep.grip) * view.width * 0.1,
        y: view.y + y * view.scale + state.shake * 3,
        r: radius * view.scale,
        squash: press,
      };
    },

    tick(seconds) {
      // Holding it up is hard: the bar trembles until it is let go.
      const effort = clamp(between(at, 0.73, 0.79) - between(at, 0.9, 0.92));
      if (effort === 0 && tremble === 0) return false;
      clock += seconds;
      tremble = effort * Math.sin(clock * 58) * 2.2;
      draw();
      return true;
    },
  };
}
