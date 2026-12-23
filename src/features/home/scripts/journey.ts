import { gsap } from "gsap";

import { CLAUSES, type Clause } from "@/config/navigation";
import { DOT_RADIUS } from "@/lib/motion/dot";
import { type Line, createLine } from "@/lib/motion/line";
import { type Pose, between, boxWithin, clamp, glide, lerp, query } from "@/lib/motion/math";
import { LINES_EVENT } from "@/lib/motion/miniature";
import { createPlayhead } from "@/lib/motion/playhead";
import { findRoute, readObstacles } from "@/lib/motion/route";

import { SCENES, type Way } from "../scenes";
import { createCodeScene } from "./code-scene";
import { createDetailsScene } from "./details-scene";
import { frame, requestDraw } from "./frame";
import { createGymScene } from "./gym-scene";
import { createHeader } from "./header";
import { isLaidOut } from "./layout";
import { createMusicScene } from "./music-scene";
import { type Drop, playOpening } from "./opening";
import type { CreateScene, Scene } from "./scene";
import { createSettling } from "./settle";
import { bindWayBack } from "./way-back";

/** A stretch of scrolling during which a stage holds still. */
type Stop = {
  scene: Scene;
  stage: HTMLElement;
  start: number;
  end: number;
  /** The progress it was last drawn at. */
  drawn: number;
  /** How far it has moved on by itself, to where it can rest. */
  drift: number;
};

/** The way from one stop to the next. */
type Leg = {
  line: Line;
  way: Record<"wide" | "narrow", Way>;
  /** Share of the way that runs along the ground, where no line is needed. */
  lead: number;
  start: number;
  end: number;
  from: Pose;
  to: Pose;
  drawn: number;
};

const NOWHERE: Pose = { x: 0, y: 0, r: 0 };

/** What the lines go around. */
const IN_THE_WAY = {
  text: "h2, p, .line, .greeting",
  solid: ".handwriting g, button",
  panels: "[data-player]",
};

/** How much softer than the page the dot starts and stops along a line. */
const SOFTNESS = 0.55;

const CREATE: Record<Clause, CreateScene> = {
  writing: createCodeScene,
  training: createGymScene,
  listening: createMusicScene,
  fussing: createDetailsScene,
};

/** Lets the browser paint and answer input before the next piece of work. */
const breathe = () =>
  "scheduler" in window && "yield" in (window.scheduler as object)
    ? (window.scheduler as { yield: () => Promise<void> }).yield()
    : new Promise<void>((resolve) => setTimeout(resolve));

export async function startJourney(root: HTMLElement) {
  document.documentElement.classList.add("journey");

  const dot = query(root, "[data-dot]");
  const glow = query(root, "[data-glow]");
  const flood = query(root, "[data-flood]");
  const thread = query<SVGSVGElement>(root, "[data-thread]");
  const hero = query(root, "[data-hero]");
  const contact = query(root, "[data-contact]");
  const header = createHeader();
  const greeting = query(contact, ".say-hi");
  const fullStop = query<SVGCircleElement>(hero, ".handwriting-dot");

  let floodPose: Pose | null = null;

  const heroScene: Scene = {
    measure() {},
    update() {},
    pose() {
      const box = boxWithin(fullStop, hero);
      return { x: box.x + box.width / 2, y: box.y + box.height / 2, r: box.width / 2 };
    },
  };

  // Everything below measures text, so the fonts have to be in place first.
  await document.fonts.ready;

  const stops: Stop[] = [{ scene: heroScene, stage: hero, start: 0, end: 0, drawn: -1, drift: 0 }];
  for (const clause of CLAUSES) {
    await breathe();
    const stage = query(root, `#${clause} > .stage`);
    const scene = CREATE[clause](stage, {
      flood: (pose) => (floodPose = pose),
      seek(progress) {
        const { start, end } = stopAt(clause);
        window.scrollTo({ top: lerp(start, end, progress), behavior: "smooth" });
      },
    });
    stops.push({ scene, stage, start: 0, end: 0, drawn: -1, drift: 0 });
  }
  // The first one is the hero.
  const stopAt = (clause: Clause) => stops[CLAUSES.indexOf(clause) + 1];

  // One to each scene, from the one before it.
  const legs: Leg[] = CLAUSES.map((clause) => ({
    line: createLine(thread),
    way: SCENES[clause].way,
    lead: 0,
    start: 0,
    end: 0,
    from: NOWHERE,
    to: NOWHERE,
    drawn: -1,
  }));

  const drop: Drop = { y: 0, squash: 0, light: 1, tug: 0 };
  let contactTop = 0;
  let greetingY = 0;

  function measureStop(stop: Stop) {
    if (stop.stage !== hero) {
      const parent = stop.stage.parentElement as HTMLElement;
      stop.start = parent.offsetTop;
      stop.end = parent.offsetTop + parent.offsetHeight - stop.stage.offsetHeight;
    }
    stop.scene.measure();
    stop.drawn = -1;
  }

  function measureLegs() {
    const width = root.offsetWidth;
    const height = window.innerHeight;

    const isStacked = isLaidOut("stacked");
    const obstacles = stops.map(({ stage }) => readObstacles(stage, IN_THE_WAY));

    contactTop = contact.offsetTop;
    greetingY = contactTop + boxWithin(greeting, contact).y + greeting.clientHeight / 2;
    header.measure();
    thread.style.height = `${root.offsetHeight}px`;
    legs.forEach((leg, index) => {
      const previous = stops[index];
      const next = stops[index + 1];
      leg.start = previous.end;
      leg.end = next.start;
      leg.from = previous.scene.pose(1);
      leg.to = next.scene.pose(0);

      const way = leg.way[isStacked ? "narrow" : "wide"];
      const at = (index: number, top: number) =>
        obstacles[index].map((box) => ({ ...box, y: box.y + top }));
      const route = findRoute(
        {
          from: { ...leg.from, y: leg.from.y + previous.end },
          to: { ...leg.to, y: leg.to.y + next.start },
          width,
          height,
          edge: previous.scene.edge && {
            x: previous.scene.edge.x + leg.from.r * 0.4,
            y: leg.from.y + previous.end,
          },
        },
        typeof way === "function" ? way(leg.to.x / width) : way,
        [...at(index, previous.end), ...at(index + 1, next.start)]
      );
      leg.line.lay(route.path);
      leg.lead = route.lead / leg.line.length;
      leg.drawn = -1;
    });
    requestDraw();
    measuredFor = `${window.innerWidth} ${window.innerHeight} ${root.offsetHeight}`;
  }

  /** The layout the last measurements belong to. */
  let measuredFor = "";

  function measure() {
    if (measuredFor === `${window.innerWidth} ${window.innerHeight} ${root.offsetHeight}`) return;
    stops.forEach(measureStop);
    measureLegs();
    window.dispatchEvent(new Event(LINES_EVENT));
  }

  /** How far along a scene is, including what it has moved on by itself. */
  const progressOf = ({ start, end, drift }: Stop, scroll: number) =>
    end > start ? clamp((scroll - start) / (end - start) + drift) : 1;

  const alongLeg = (leg: Leg, t: number) =>
    Math.max(glide(t, SOFTNESS), leg === legs[0] ? drop.tug / leg.line.length : 0);

  /** Where the dot is in the window when the page is `scroll` pixels down. */
  function locate(scroll: number): Pose {
    for (let i = 0; i < legs.length; i++) {
      const leg = legs[i];
      if (scroll >= leg.start && scroll < leg.end) {
        const t = clamp((scroll - leg.start) / (leg.end - leg.start));
        const { x, y } = leg.line.pointAt(alongLeg(leg, t));
        return { x, y: y - window.scrollY, r: lerp(leg.from.r, leg.to.r, t) };
      }
    }

    const stop = stops.findLast((candidate) => scroll >= candidate.start) ?? stops[0];
    const pose = stop.scene.pose(progressOf(stop, scroll));
    // Above and below its track a stage scrolls with the page; in between it holds still.
    const { scrollY } = window;
    const top = Math.max(stop.start - scrollY, 0) + Math.min(stop.end - scrollY, 0);
    return { ...pose, y: pose.y + top };
  }

  const playhead = createPlayhead();
  const settle = createSettling(stops);
  let drawnFor = "";
  let isEnding: boolean | null = null;

  /** 1 while the sand still covers the window after a jump back into the page, then less. */
  const curtain = { share: 0 };

  /** Where the dot has been put, for whoever shows this page in a frame. */
  let shownAt: { x: number; y: number } | null = null;

  function render(_time?: number, deltaMs = 16) {
    const { scroll } = playhead;

    let isMoving = settle(scroll, Math.min(deltaMs, 50) / 1000);
    for (const { scene, start, end } of stops) {
      const isOnScreen = scroll > start - window.innerHeight && scroll < end + window.innerHeight;
      if (isOnScreen && scene.tick?.(Math.min(deltaMs, 50) / 1000)) isMoving = true;
    }

    // Nothing to draw while the page rests.
    const position = `${scroll.toFixed(2)} ${window.scrollY} ${drop.y} ${drop.squash} ${drop.light} ${drop.tug} ${curtain.share}`;
    if (position === drawnFor && !isMoving && !frame.isDue) return;
    drawnFor = position;
    frame.isDue = false;

    let isTraveling = false;
    for (const leg of legs) {
      const t = clamp((scroll - leg.start) / (leg.end - leg.start));
      if (t > 0 && t < 1) isTraveling = true;
      const along = alongLeg(leg, t);
      if (t < 1 ? along === leg.drawn : leg.drawn === 1) continue;
      leg.drawn = t < 1 ? along : 1;
      // The dot winds the line up again as it arrives.
      const tail = between(scroll, leg.end - window.innerHeight * 0.45, leg.end) ** 1.5;
      const head = Math.max(along, leg.lead);
      const isVisible = t < 1 && along > leg.lead;
      leg.line.draw(clamp(tail, leg.lead, head), head, isVisible);
    }

    for (const stop of stops) {
      const { scene, start, end } = stop;
      if (end === start) continue;
      const progress = progressOf(stop, scroll);
      if (progress === stop.drawn) continue;
      stop.drawn = progress;
      scene.update(progress);
    }

    const pose = locate(scroll);
    // Scenes place a pressed dot themselves; the opening presses it against the baseline.
    const squash = drop.squash + (pose.squash ?? 0);
    const y = pose.y + drop.y + drop.squash * pose.r;
    const scale = pose.r / DOT_RADIUS;
    dot.style.transform = `translate3d(${pose.x}px, ${y}px, 0) scale(${scale / Math.sqrt(1 - squash)}, ${scale * (1 - squash)})`;
    glow.style.transform = `translate3d(${pose.x}px, ${y}px, 0)`;
    glow.style.opacity = String(drop.light);

    // Measured by what is drawn, so the sand gets there before the last section does.
    const contactY = contactTop - scroll;
    let sand = contactY > 0 ? floodPose : null;
    if (curtain.share > 0) {
      const { innerWidth: width, innerHeight: height } = window;
      const reach = Math.hypot(Math.max(pose.x, width - pose.x), Math.max(y, height - y));
      sand = { x: pose.x, y, r: lerp(pose.r, reach, curtain.share) };
    }
    flood.style.clipPath = sand
      ? `circle(${sand.r}px at ${sand.x}px ${sand.y}px)`
      : "circle(0 at 50% 50%)";
    // It leaves the dot's own color behind on its way to sand.
    const fill = sand ? clamp((sand.r - pose.r) / (window.innerHeight * 0.2)) : 0;
    flood.style.setProperty("--fill", String(fill));
    // One scene lies above it, and coming back to that it has to cover it.
    flood.style.zIndex = curtain.share > 0 ? "4" : "";
    const isAtEnd = contactY <= 0;
    shownAt = sand || isAtEnd ? null : { x: pose.x, y };
    dot.style.visibility = shownAt ? "visible" : "hidden";

    // The last section stays unseen until the sand covers the window and it is in place.
    const isShown = contactY <= 4;
    if (isShown !== isEnding) {
      isEnding = isShown;
      contact.toggleAttribute("data-shown", isShown);
    }
    // The pen waits until there is someone to see it write.
    if (isShown && greetingY - window.scrollY < window.innerHeight * 0.8) {
      contact.dataset.seen = "";
    }

    header.draw({ sand, isAtEnd, isCovered: curtain.share > 0, isTraveling });
  }

  // The same as `measure`, in pieces, so the page stays responsive while it opens.
  for (const stop of stops) {
    measureStop(stop);
    await breathe();
  }
  measureLegs();
  window.miniature = {
    get lines() {
      return legs.map(({ line }) => line.d);
    },
    get dot() {
      return shownAt;
    },
  };
  window.dispatchEvent(new Event(LINES_EVENT));
  await breathe();

  playhead.start({ leap: 2.5, onRefresh: measure });

  bindWayBack(contact, { trackOf: stopAt, jumpTo: playhead.jumpTo, curtain });

  // Its links can be reached by keyboard before it is there; then the page catches up.
  contact.addEventListener("focusin", () => {
    if (!contact.hasAttribute("data-shown")) {
      window.scrollTo({ top: contactTop, behavior: "instant" });
    }
  });

  gsap.ticker.add(render);
  render();
  playOpening(hero, drop, heroScene.pose(0));
}
