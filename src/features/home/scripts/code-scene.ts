import { type Timeline, createTimeline } from "animejs/timeline";
import { stagger } from "animejs/utils";

import { type Pose, between, boxWithin, clamp, easeInOut, lerp, query } from "@/lib/motion/math";
import { type Spring, step } from "@/lib/spring";

import { createFiles } from "./files";
import type { Scene, Tools } from "./scene";
import { nearest, nearestStep, stepped } from "./steps";

type Token = { element: HTMLElement; key: string; x: number; y: number };

const FIRST_FILE_END = 0.34;
const SECOND_FILE_START = 0.7;
/** Where the tabs lead: to the moment their file is there and holds still. */
const TAB_MOMENTS = [0.02, SECOND_FILE_START + 0.04];
/** The second time around it only stops where Go says it differently. */
const GO_STOPS = [1, 3, 6];
/** Share of the way from line to line that is spent on one. */
const HOLD = 0.6;

/** Pairs up what two lines have in common, in order (longest common subsequence). */
function matchTokens(from: Token[], to: Token[]) {
  const lengths = Array.from({ length: from.length + 1 }, () => new Uint16Array(to.length + 1));
  for (let i = from.length - 1; i >= 0; i--) {
    for (let j = to.length - 1; j >= 0; j--) {
      lengths[i][j] =
        from[i].key === to[j].key
          ? lengths[i + 1][j + 1] + 1
          : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }

  const pairs: [Token, Token][] = [];
  for (let i = 0, j = 0; i < from.length && j < to.length;) {
    if (from[i].key === to[j].key) pairs.push([from[i++], to[j++]]);
    else if (lengths[i + 1][j] >= lengths[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

/**
 * What a debugger would show beside each line. The numbers are real: they come
 * from running the very function on screen, a few frames into its motion.
 */
function trace(frames: number) {
  const spring: Spring = { value: 0, velocity: 0, tension: 170, friction: 26 };
  const dt = 1 / 60;
  for (let i = 0; i < frames; i++) step(spring, 1, dt);

  const pull = (1 - spring.value) * spring.tension;
  const drag = spring.velocity * spring.friction;
  step(spring, 1, dt);

  // In the order of the lines, without those a debugger would not stop at.
  const show = (name: string, value: number) => ({ name, value: value.toFixed(2) });
  return [
    null,
    { name: "dt", value: dt.toFixed(3) },
    show("pull", pull),
    show("drag", drag),
    show("velocity", spring.velocity),
    show("value", spring.value),
    show("value", spring.value),
    null,
  ];
}

type Stop = Pose & { end: number; entry: { name: string; value: string } };

/**
 * The dot is a breakpoint in the gutter. It steps through the TypeScript
 * version, rewrites it in Go on its way back up, then steps through that.
 * Both compute the same, so the values beside the lines are the same too.
 */
export function createCodeScene(stage: HTMLElement, { seek }: Pick<Tools, "seek">): Scene {
  const { files, tabs, select } = createFiles(stage);
  const activeLine = query(stage, "[data-active-line]");
  const watch = query(stage, "[data-watch]");
  const container = files[0].parentElement as HTMLElement;
  const tabList = query(stage, "[data-tabs]");
  const values = trace(5);

  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener("click", () => seek(TAB_MOMENTS[index]));
  }

  /** The lines the dot stops at, and where their code ends. */
  let stops: Stop[][] = [];
  /** When the dot is at which height while it rewrites the code. */
  let ascent: { time: number; y: number }[] = [];
  /** The moments at which no line is half rewritten. */
  let rests: number[] = [];
  let lineHeight = 0;
  let top = 0;
  let isNarrow = false;
  let morph: Timeline | null = null;
  let shown = -1;
  let watched = "";

  const readTokens = (line: Element): Token[] =>
    Array.from(line.querySelectorAll<HTMLElement>(":scope > span"))
      // The comma that only a wrapped signature has may be hidden.
      .filter((element) => element.textContent?.trim() && element.offsetParent)
      .map((element) => ({
        element,
        key: element.textContent!.trim().toLowerCase(),
        x: element.offsetLeft,
        y: element.offsetTop,
      }));

  /**
   * One line after the other, from the bottom up, as the dot reaches them: what
   * only the old language needs goes first, what both share slides over, and
   * the rest of the new language fills the gaps. Lines that barely change pass
   * quickly, the signature takes its time.
   */
  function buildMorph(lines: HTMLElement[][]) {
    morph?.revert();
    const timeline = createTimeline({ autoplay: false, defaults: { ease: "linear" } });
    let start = 0;
    ascent = [];
    rests = [0];

    for (let index = lines[0].length - 1; index >= 0; index--) {
      const line = lines[0][index];
      const from = readTokens(line);
      const to = readTokens(lines[1][index]);
      const pairs = matchTokens(from, to);

      const leaving = from.filter((token) => !pairs.some(([a]) => a === token));
      const entering = to.filter((token) => !pairs.some(([, b]) => b === token));
      const elements = (tokens: Token[]) => tokens.map((token) => token.element);
      const change = entering.length + leaving.filter(({ key }) => key !== ";").length;
      const travel = change > 5 ? 900 : change > 0 ? 340 : 160;
      // The dot was never on the closing brace, so it does not go back there.
      if (from.length > 1 && index > 0) {
        ascent.push({ time: start, y: top + line.offsetTop + lineHeight / 2 });
      }

      if (leaving.length) {
        timeline.add(elements(leaving), { opacity: 0, x: -4, duration: travel * 0.32 }, start);
      }
      for (const [a, b] of pairs) {
        timeline
          .add(
            a.element,
            { x: b.x - a.x, y: b.y - a.y, duration: travel, ease: "inOut(3)" },
            start + 60
          )
          .add(a.element, { opacity: 0, duration: 40 }, start + travel + 60)
          .add(b.element, { opacity: { from: 0 }, duration: 40 }, start + travel + 30);
      }
      if (entering.length) {
        // Right as the old ones have gone, so they never cover each other.
        const arrival = start + travel * 0.28;
        timeline
          .add(
            elements(entering),
            {
              opacity: { from: 0 },
              y: { from: 5 },
              duration: travel * 0.3,
              delay: stagger(travel * 0.05),
              ease: "out(2)",
            },
            arrival
          )
          .add(elements(entering), { "--fresh": { from: 1, to: 0 }, duration: 620 }, arrival);
      }
      start += change > 0 ? travel + 100 : from.length ? 70 : 0;
      if (change > 0) rests.push(start);
    }
    rests = rests.map((time) => time / timeline.duration);
    morph = timeline;
  }

  /** `t` is how much of the first file has turned into the second. */
  function show(t: number) {
    const state = t === 0 ? 0 : t === 1 ? 3 : t < 0.5 ? 1 : 2;
    if (state === shown) return;
    shown = state;
    select(t < 0.5 ? 0 : 1);
    files.forEach((file, i) => {
      // In between both are on screen, trading tokens.
      file.style.visibility = t === i || (t > 0 && t < 1) ? "visible" : "hidden";
    });
  }

  /** How much of the code is rewritten when the page is scrolled this far. */
  function rewritten(progress: number) {
    const t = between(progress, FIRST_FILE_END, SECOND_FILE_START);
    return t < 0.001 ? 0 : t > 0.999 ? 1 : t;
  }

  /** How high the dot is while it rewrites the code. */
  function climb(t: number) {
    const time = t * (morph?.duration ?? 0);
    const next = ascent.findIndex((point) => point.time > time);
    if (next === 0) return ascent[0].y;
    const from = ascent.at(next === -1 ? -1 : next - 1)!;
    const until = next === -1 ? from.time + 1 : ascent[next].time;
    const to = next === -1 ? stops[1][0] : ascent[next];
    // It rests on a line and moves on at the end of its time there.
    return lerp(from.y, to.y, easeInOut(between(time, lerp(from.time, until, 0.45), until)));
  }

  /** Where the dot is among the lines of a file: 2.5 is halfway from the third to the fourth. */
  const positionIn = (file: number, progress: number) =>
    stepped(
      file === 0 ? between(progress, 0, FIRST_FILE_END) : between(progress, SECOND_FILE_START, 1),
      stops[file].length - 1,
      HOLD
    );

  function pose(progress: number): Pose {
    const along = (file: number) => {
      const position = positionIn(file, progress);
      const index = Math.min(Math.floor(position), stops[file].length - 2);
      const { x, y, r } = stops[file][index];
      return { x, r, y: lerp(y, stops[file][index + 1].y, position - index) };
    };

    if (progress <= FIRST_FILE_END) return along(0);
    if (progress >= SECOND_FILE_START) return along(1);

    const t = rewritten(progress);
    const [{ x, r }] = stops[1];
    return { x, y: climb(t), r: r * (1 + Math.min(1, Math.sin(t * Math.PI) * 3) * 0.35) };
  }

  function drawWatch(progress: number, t: number, isHere: boolean) {
    const file = t === 1 ? 1 : 0;
    const isQuiet = !isHere || (t > 0 && t < 1);
    const position = positionIn(file, progress);
    const index = Math.round(position);
    const stop = stops[file][index];
    const entry = isQuiet ? null : stop.entry;

    watch.style.opacity = entry ? String(clamp(1.5 - Math.abs(position - index) * 6)) : "0";
    const line = `${file} ${index}`;
    if (!entry || line === watched) return;
    watched = line;
    // Beside the line where there is room for it, below the code on phones.
    watch.textContent = isNarrow ? `${entry.name} = ${entry.value}` : entry.value;
    if (isNarrow) return watch.style.removeProperty("transform");

    const y = stop.y - top - lineHeight / 2;
    let place = `${stop.end}px, ${y}px`;
    if (stop.end + watch.offsetWidth > container.offsetWidth) {
      // Behind the signature there is no room, but above its end there is.
      place = `${stop.end - watch.offsetWidth}px, ${y - lineHeight}px`;
    }
    watch.style.transform = `translate(${place})`;
  }

  function update(progress: number) {
    const t = rewritten(progress);
    if (morph) morph.seek(t * morph.duration);
    show(t);
    tabList.style.setProperty("--file", easeInOut(t).toFixed(3));

    const { y } = pose(progress);
    activeLine.style.transform = `translateY(${y - top - lineHeight / 2}px)`;
    // A line is only active while the dot is there.
    const isHere = progress > 0 && progress < 1;
    activeLine.style.opacity = isHere ? (t > 0 && t < 1 ? "0.55" : "1") : "0";
    drawWatch(progress, t, isHere);
  }

  return {
    measure() {
      const wasAt = morph ? morph.currentTime : 0;
      morph?.seek(0);

      const origin = boxWithin(container, stage);
      const fontSize = parseFloat(getComputedStyle(container).fontSize);
      const lines = files.map((file) => Array.from(file.querySelectorAll<HTMLElement>(".line")));
      lineHeight = lines[0][0].offsetHeight;
      top = origin.y;
      isNarrow = getComputedStyle(watch).position === "static";
      watched = "";

      stops = lines.map((list, file) =>
        list
          .filter((line) => line.textContent?.trim())
          .flatMap((line, index) => {
            const entry = values[index];
            if (!entry || (file === 1 && !GO_STOPS.includes(index))) return [];
            const last = line.lastElementChild as HTMLElement;
            return {
              x: origin.x + fontSize * 0.95,
              y: origin.y + line.offsetTop + lineHeight / 2,
              r: fontSize * 0.42,
              end: last.offsetLeft + last.offsetWidth,
              entry,
            };
          })
      );
      buildMorph(lines);
      morph?.seek(wasAt);
    },

    update,

    pose,

    rest(progress) {
      if (progress < FIRST_FILE_END) {
        return nearestStep(progress / FIRST_FILE_END, stops[0].length - 1, HOLD) * FIRST_FILE_END;
      }
      const inSecond = (progress - SECOND_FILE_START) / (1 - SECOND_FILE_START);
      if (inSecond >= 0) {
        const step = nearestStep(inSecond, stops[1].length - 1, HOLD);
        return lerp(SECOND_FILE_START, 1, step);
      }
      const t = nearest(between(progress, FIRST_FILE_END, SECOND_FILE_START), rests);
      return lerp(FIRST_FILE_END, SECOND_FILE_START, t);
    },
  };
}
