import { gsap } from "gsap";

import { DOT_RADIUS } from "@/lib/motion/dot";
import { type Line, createLine } from "@/lib/motion/line";
import { between, boxWithin, clamp, glide, lerp, query } from "@/lib/motion/math";
import { createPlayhead } from "@/lib/motion/playhead";
import { type Drafts, type Shape, findRoute, readObstacles } from "@/lib/motion/route";

import { leave, wake } from "./wake";

type Station = {
  element: HTMLElement;
  /** Missing for the first and the last one, which are full stops. */
  project?: HTMLElement;
  /** The dark screen the dot shines through while the project is asleep. */
  glass?: { element: HTMLElement; x: number; y: number; height: number };
  x: number;
  y: number;
  r: number;
};

type Leg = {
  line: Line;
  start: number;
  end: number;
  drawn: number;
};

/** A project wakes up just before the dot is in place, and dozes off once it has clearly left. */
const AWAKE_AT = 0.985;
const ASLEEP_AT = 0.95;

/** How much softer than the page the dot starts and stops along a line. */
const SOFTNESS = 0.5;

/** The ways the dot takes. From the title to the first project: */
const FIRST: Drafts = [
  [0.12, 0.5, 0.05, -0.5],
  [0.2, 0.3, 0.1, -0.6],
];
/** From one project to the next. If there are more of them, these take turns. */
const BETWEEN: readonly Drafts[] = [
  [
    [0.1, 0.8, 0.1, -0.7],
    [0.2, 0.6, 0.3, -0.5],
    [0.05, 0.4, 0.95, 0.5, 0, 0.2, 0.1, -0.4],
  ],
  [
    [0.05, 0.95, 0.2, -0.7],
    [0.3, 0.6, 0.3, -0.5],
    [0.2, 0.4, 0.96, 0.55, 0, 0.2, 0.2, -0.4],
  ],
];
/** And from the last one to the end of the page. */
const LAST: Drafts = [
  [0.1, 0.5, 0.2, -0.3],
  [-0.2, 0.5, 0, -0.4],
];
/** For phones: beside the words, down the margin on the right. */
const MARGIN: Shape = [0.3, 0.12, 0.965, 0.5, 0, 0.2, 0.3, -0.3];
/** The same, for a full stop that has words above it. */
const LANDING: Shape = [0.25, 0.4, 0.94, 0.62, 0, 0.15, 0.25, 0];

/** Where an element belongs, no matter how far it has moved away from there. */
function placeWithin(element: HTMLElement, root: HTMLElement) {
  let [x, y] = [0, 0];
  let at: HTMLElement | null = element;
  while (at && at !== root) {
    x += at.offsetLeft;
    y += at.offsetTop;
    at = at.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

/**
 * Leads the dot from the title through all projects to the end of the page. It
 * slips behind each exhibit, comes out again as the large disc, and drops from
 * there to the next one.
 */
export async function startTour(root: HTMLElement) {
  const dot = query(root, "[data-dot]");
  const thread = query<SVGSVGElement>(root, "[data-thread]");
  await document.fonts.ready;

  const station = (element: HTMLElement, project?: HTMLElement): Station => ({
    element,
    project,
    x: 0,
    y: 0,
    r: 0,
  });
  const projects = Array.from(root.querySelectorAll<HTMLElement>("[data-project]"));
  const stations = [
    station(query(root, "[data-title-stop]")),
    ...projects.map((project) => station(query(project, "[data-disc]"), project)),
    station(query(root, "[data-end-stop]")),
  ];
  const legs: Leg[] = stations
    .slice(1)
    .map(() => ({ line: createLine(thread), start: 0, end: 0, drawn: -1 }));

  /** How much lower a screen sits while it is off, in pixels. */
  let sunk = 0;
  let measuredFor = "";
  let isDue = true;

  function measure() {
    const width = root.clientWidth;
    const height = window.innerHeight;
    const size = `${width} ${height} ${root.offsetHeight}`;
    if (size === measuredFor) return;
    measuredFor = size;
    isDue = true;

    if (projects[0]) sunk = parseFloat(getComputedStyle(projects[0]).getPropertyValue("--sunk"));
    for (const stop of stations) {
      const box = boxWithin(stop.element, root);
      stop.x = box.x + box.width / 2;
      stop.y = box.y + box.height / 2;
      // Between the projects it is as large as the hand it lends them, see `Disc.astro`.
      const hand = stop.project?.querySelector("[data-hand]");
      stop.r = (hand ? parseFloat(getComputedStyle(hand).width) : box.width) / 2;
      const screens = stop.project?.querySelectorAll<HTMLElement>("[data-glass]") ?? [];
      const element = Array.from(screens).find((screen) => screen.offsetWidth > 0);
      if (element) {
        const { x, y } = placeWithin(element, root);
        stop.glass = { element, x, y: y + sunk, height: element.offsetHeight };
      }
    }
    const words = readObstacles(root, { text: "h1, h2, p:not([data-exhibit] *)", solid: "button" });
    const pills = Array.from(root.querySelectorAll(".pill"), (pill) => boxWithin(pill, root));
    const limit = document.documentElement.scrollHeight - height;
    thread.style.height = `${root.offsetHeight}px`;

    legs.forEach((leg, index) => {
      const [from, to] = [stations[index], stations[index + 1]];
      // The dot sets off while its disc leaves the window, and arrives as the next comes in.
      const arrival = width < 640 ? 0.7 : 0.6;
      leg.end = Math.min(Math.max(to.y - height * arrival, height * 0.13), limit - 4);
      // An exhibit may be taller than the window, and nobody wants to be left in the middle of it.
      const bottom = from.glass ? from.glass.y - sunk + from.glass.height : from.y;
      const away = Math.max(from.y - height * 0.3, bottom - height * 0.72);
      leg.start = index === 0 ? 0 : Math.min(away, leg.end - height * 0.4);
      const isFirst = index === 0;
      const wide = !to.project ? LAST : isFirst ? FIRST : BETWEEN[(index - 1) % BETWEEN.length];
      const narrow = to.project ? [wide[0], MARGIN] : [LANDING];
      const inTheWay = [...words, ...pills].filter(
        (box) => box.y > from.y - height * 0.2 && box.y < to.y + height * 0.2
      );
      const { path } = findRoute(
        { from, to, width, height },
        width >= 960 ? wide : narrow,
        inTheWay
      );
      leg.line.lay(path);
      leg.drawn = -1;
    });
  }

  const playhead = createPlayhead();
  /** How far the dot goes on a leg by itself, without anyone scrolling. */
  const own = { t: 0, leg: legs[0] };
  const ownMotion = { overwrite: true, onUpdate: () => (isDue = true) };

  const scrolledOf = (leg: Leg, scroll: number) =>
    clamp((scroll - leg.start) / (leg.end - leg.start));
  const progressOf = (leg: Leg, scroll: number) =>
    Math.max(scrolledOf(leg, scroll), leg === own.leg ? own.t : 0);

  /** Puts the dot on the line, in the page rather than in the window, so it scrolls along. */
  function placeDot(scroll: number) {
    const index = legs.findIndex((leg) => scroll < leg.end);
    const isAtEnd = index < 0;
    const leg = isAtEnd ? (legs.at(-1) as Leg) : legs[index];
    const t = isAtEnd ? 1 : progressOf(leg, scroll);
    const [from, to] = [stations[legs.indexOf(leg)], stations[legs.indexOf(leg) + 1]];
    const { x, y } = leg.line.pointAt(glide(t, SOFTNESS));
    const r = lerp(from.r, to.r, t);
    dot.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${r / DOT_RADIUS})`;
    for (const [at, { glass }] of stations.entries()) {
      if (!glass) continue;
      const { style } = glass.element;
      if (glass !== to.glass) {
        // The light of a screen that has just come on is only covered by its picture.
        if (at > stations.indexOf(to)) style.removeProperty("--dot-y");
        continue;
      }
      style.setProperty("--dot-x", `${(x - glass.x).toFixed(1)}px`);
      style.setProperty("--dot-y", `${(y - glass.y).toFixed(1)}px`);
      style.setProperty("--dot-r", `${r.toFixed(1)}px`);
    }
    // In between it is the disc.
    const isDisc = from.project !== undefined && t === 0;
    dot.style.visibility = isDisc ? "hidden" : "visible";
  }

  /** It gives a little as it becomes a full stop again. */
  const bounce = () =>
    gsap.fromTo(
      query(dot, "i"),
      { scaleX: 1.22, scaleY: 0.7, transformOrigin: "50% 100%" },
      { scaleX: 1, scaleY: 1, duration: 0.8, ease: "elastic.out(1, 0.45)" }
    );

  let hasLanded = false;
  function land(isThere: boolean) {
    if (isThere === hasLanded) return;
    hasLanded = isThere;
    if (isThere) bounce();
    // The knock draws the line under the last word.
    root.toggleAttribute("data-has-landed", isThere);
  }

  /** Shows whoever waits at the top that the full stop wants to leave, as on the homepage. */
  function invite() {
    if (window.scrollY > 4) return;
    const { onUpdate } = ownMotion;
    const pulling = gsap
      .timeline({ delay: 1.4, repeat: 1, repeatDelay: 4 })
      // The dot sets off slowly, so half of this is what one sees.
      .to(own, {
        t: () => 96 / legs[0].line.length,
        duration: 0.5,
        ease: "power3.out",
        onUpdate,
      })
      .to(own, { t: 0, duration: 0.2, ease: "power3.in", onUpdate }, "+=0.12")
      .add(() => void bounce());
    const stop = () => {
      pulling.kill();
      gsap.to(own, { t: 0, duration: 0.15, ...ownMotion });
    };
    window.addEventListener("scroll", stop, { once: true, passive: true });
  }

  let resting = 0;
  let restedAt = 0;

  /**
   * Nobody should have to look at a screen that is off, or at a sentence without its
   * full stop. If the page stands still and the dot is on its way to one that is
   * there already, it goes on alone.
   */
  function goOn() {
    const scroll = window.scrollY;
    const index = legs.findIndex((leg) => scroll < leg.end);
    const next = stations[index + 1];
    if (index < 0) return;
    const { innerHeight } = window;
    const isThere = next.glass
      ? scroll + innerHeight - next.glass.y >= Math.min(next.glass.height, innerHeight * 0.8) * 0.55
      : next.y - scroll < innerHeight * 0.85;
    if (!isThere) return;
    const leg = legs[index];
    const t = scrolledOf(leg, scroll);
    // It may be there already, and waits for the page to catch up.
    if (t < 0.15 || (restedAt && own.leg === leg)) return;
    restedAt = t;
    Object.assign(own, { t: progressOf(leg, scroll), leg });
    gsap.to(own, { t: 1, duration: 0.4 + (1 - t) * 0.8, ease: "power2.inOut", ...ownMotion });
  }

  /** On the way back up the dot belongs to the page again. */
  function onScroll(scroll: number) {
    window.clearTimeout(resting);
    resting = window.setTimeout(goOn, 200);
    if (own.t === 0 || own.leg === undefined) return;
    if (restedAt && scrolledOf(own.leg, scroll) < restedAt - 0.1) {
      restedAt = 0;
      gsap.to(own, { t: 0, duration: 0.4, ease: "power2.out", ...ownMotion });
    }
  }

  let drawnFor = -1;

  function render() {
    const { scroll } = playhead;
    if (scroll === drawnFor && !isDue) return;
    drawnFor = scroll;
    isDue = false;

    const height = window.innerHeight;
    legs.forEach((leg, index) => {
      const t = progressOf(leg, scroll);
      if (t !== leg.drawn) {
        leg.drawn = t;
        const head = glide(t, SOFTNESS);
        // The dot winds the line up behind it as it arrives.
        const tail = between(t, 0.62, 1) ** 1.6;
        leg.line.draw(Math.min(tail, head), head, t > 0 && t < 1);
      }

      // The disc drains into the dot that leaves it.
      const left = stations[index].project;
      if (left) {
        left.style.setProperty("--left-behind", (1 - between(t, 0.04, 0.5) ** 2).toFixed(3));
        if (t > 0.02 && t < 1) leave(left);
      }

      const { project, y } = stations[index + 1];
      if (!project) return land(t === 1);
      const isAwake = project.dataset.awake !== undefined;
      const offset = (y - scroll - height / 2) / height;
      const isInUse = project.querySelector(":focus-visible") !== null;
      if (!isAwake && (t >= AWAKE_AT || isInUse)) project.dataset.awake = "";
      else if (isAwake && t < ASLEEP_AT && !isInUse) delete project.dataset.awake;
      // Whoever jumps past it has yet to see it start.
      if ((t >= AWAKE_AT || isInUse) && Math.abs(offset) < 0.6) wake(project);
      if (Math.abs(offset) < 1.3) project.style.setProperty("--drift", offset.toFixed(4));
    });
    placeDot(scroll);
  }

  measure();
  playhead.start({ leap: 2, onScroll, onRefresh: measure });
  new ResizeObserver(measure).observe(root);
  // Someone may get to an exhibit with the keyboard before the dot does.
  for (const type of ["focusin", "focusout"]) root.addEventListener(type, () => (isDue = true));

  // The browser loads pictures late, and those behind a closed screen only once it opens.
  const arriving = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        arriving.unobserve(target);
        for (const picture of target.querySelectorAll("img")) {
          if (picture.offsetWidth > 0) picture.loading = "eager";
        }
      }
    },
    { rootMargin: "100%" }
  );
  for (const project of projects) arriving.observe(project);

  document.documentElement.classList.add("touring");
  gsap.ticker.add(render);
  render();
  invite();
}
