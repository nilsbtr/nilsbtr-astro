import { animate } from "animejs/animation";
import { spring } from "animejs/easings/spring";
import { splitText } from "animejs/text";
import { stagger } from "animejs/utils";
import { gsap } from "gsap";

import { type Pose, between, boxWithin, easeInOut, lerp, query } from "@/lib/motion/math";

import { DETAILS } from "../details";
import { requestDraw } from "./frame";
import { createGuides } from "./guides";
import { createLoupe } from "./loupe";
import { createPlayer } from "./player";
import { createShow } from "./player-show";
import type { Scene, Tools } from "./scene";
import { bezier, nearest, nearestStep, stepped } from "./steps";

const LAST = DETAILS.length - 1;
/** Scrolling this far takes the slider back from whoever dragged it. */
const TAKE_BACK_PX = 60;

const SLIDE = [0.02, 0.6] as const;
/** Share of the way from detail to detail that is spent on one. */
const REST = 0.7;
const LEAP = [0.665, 0.765] as const;
/** In between, the finished sentence gets a moment of its own. */
const FLOOD = [0.835, 0.99] as const;

/** Center and radius of a full stop, measured from the glyph itself. */
function measureFullStop(element: HTMLElement, stage: HTMLElement): Pose {
  const style = getComputedStyle(element);
  const context = document.createElement("canvas").getContext("2d")!;
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const glyph = context.measureText(".");

  const probe = document.createElement("span");
  probe.style.cssText = "display:inline-block;width:0;height:0";
  element.prepend(probe);
  const baseline = boxWithin(probe, stage);
  probe.remove();

  // As large as the full stops in the titles of the other pages.
  const r = parseFloat(style.fontSize) * 0.095;
  return {
    x: baseline.x - glyph.actualBoundingBoxLeft + r,
    y: baseline.y - r,
    r,
  };
}

/**
 * The dot is the handle of a slider that adds one detail after another. When
 * all are in, it leaps to the end of the sentence, becomes its full stop, and
 * grows until it is the page.
 */
export function createDetailsScene(stage: HTMLElement, { flood }: Pick<Tools, "flood">): Scene {
  const workbench = query(stage, "[data-details]");
  const card = query(workbench, "[data-player]");
  const guides = createGuides(card, createLoupe(card));
  let shown = LAST;
  const player = createPlayer(workbench, {
    applyLevel(_, level) {
      guides.show(level);
      show.stop();
      if (level === 3) show.countUp();
      if (level > shown && level === LAST) {
        show.glide();
        player.showPress();
      }
      shown = level;
    },
    onToggle: () => show.stop(),
  });
  const show = createShow(player);
  const slider = query(stage, "[data-slider]");
  const fullStop = query(stage, "[data-full-stop]");
  const { chars } = splitText(query(stage, "[data-last-word]"), { chars: true });

  const thumb = { value: 0 };
  const moveThumb = (value: number, duration: number) =>
    gsap.to(thumb, { value, duration, ease: "power3", overwrite: true, onUpdate: requestDraw });
  /** Where the page was when someone last moved the slider, while it is theirs. */
  let draggedAt: number | null = null;
  /** On its way back to where the scroll wants it. */
  let isReturning = false;
  /** Where the scroll wants it. */
  let scrolledTo = 0;
  let track = { x: 0, y: 0, width: 0, height: 0 };
  let stop: Pose = { x: 0, y: 0, r: 0 };
  let landed = false;
  /** What the full stop is too large by when it arrives. */
  const impact = { value: 0 };
  let isStacked = false;

  // A pointer moves the thumb freely, the keyboard goes from detail to detail.
  player.range.addEventListener("pointerdown", () => (player.range.step = "any"));
  player.range.addEventListener("keydown", () => (player.range.step = "1"));
  player.range.addEventListener("input", () => {
    if (draggedAt === null && !isReturning) thumb.value = scrolledTo;
    draggedAt = window.scrollY;
    const value = Number(player.range.value);
    // Close behind a finger, at an easier pace for the keyboard.
    moveThumb(value, player.range.step === "any" ? 0.09 : 0.3);
    player.setLevel(Math.round(value), false);
  });
  player.range.addEventListener("change", () => {
    if (draggedAt !== null) moveThumb(Math.round(Number(player.range.value)), 0.18);
  });

  const thumbPose = (value: number): Pose => ({
    x: track.x + 14 + (track.width - 28) * (value / LAST),
    y: track.y + track.height / 2,
    r: 14,
  });

  function pose(progress: number): Pose {
    if (progress <= LEAP[0]) {
      const isFree = draggedAt === null && !isReturning;
      return thumbPose(isFree ? stepped(between(progress, ...SLIDE), LAST, REST) : thumb.value);
    }

    // Beside each other it swings below the words; on top of each other it takes the margin.
    const t = easeInOut(between(progress, ...LEAP));
    const from = thumbPose(draggedAt === null && !isReturning ? LAST : thumb.value);
    const { offsetWidth: width, offsetHeight: height } = stage;
    const low = Math.min(Math.max(from.y, stop.y) + height * 0.2, height - 20);
    const curve = isStacked
      ? [
          from,
          { x: width - 9, y: lerp(from.y, stop.y, 0.25) },
          { x: width - 9, y: lerp(from.y, stop.y, 0.95) },
          stop,
        ]
      : [from, { x: from.x - width * 0.04, y: low }, { x: stop.x + width * 0.07, y: low }, stop];
    // It keeps its size on the way, so nobody loses it, and only shrinks to land.
    // In the margin beside the player there is less room.
    const r = lerp(from.r, stop.r, t ** (isStacked ? 1.8 : 5)) + impact.value * stop.r;
    return { ...bezier(curve, t), r };
  }

  /** The dot lands, and the word it lands beside feels it. */
  function land() {
    gsap.fromTo(
      impact,
      { value: 0.6 },
      { value: 0, duration: 0.5, ease: "back.out(2.5)", overwrite: true, onUpdate: requestDraw }
    );
    animate(chars, {
      y: [0, "-0.09em", 0],
      duration: 620,
      delay: stagger(26, { from: "last" }),
      ease: spring({ bounce: 0.45, duration: 520 }),
    });
  }

  return {
    measure() {
      track = boxWithin(slider, stage);
      stop = measureFullStop(fullStop, stage);
      isStacked = track.y > stop.y + 60 && track.x < stage.offsetWidth * 0.3;
    },

    update(progress) {
      if (draggedAt !== null && Math.abs(window.scrollY - draggedAt) > TAKE_BACK_PX) {
        draggedAt = null;
        isReturning = true;
      }
      scrolledTo = stepped(between(progress, ...SLIDE), LAST, REST);
      if (isReturning) moveThumb(scrolledTo, 0.3);
      else if (draggedAt === null) player.setLevel(Math.round(scrolledTo));

      // The slider keeps an empty handle once the dot has gone.
      const hasLeft = progress > LEAP[0] + 0.01;
      if (hasLeft !== workbench.hasAttribute("data-left")) {
        workbench.toggleAttribute("data-left", hasLeft);
        // The finished player stands on its own; the way back explains it again.
        if (hasLeft) guides.clear();
        else guides.show(player.level);
      }
      const hasLanded = progress >= LEAP[1];
      if (hasLanded && !landed) land();
      landed = hasLanded;

      const flooded = between(progress, ...FLOOD);
      if (flooded === 0) return flood(null);
      const reach = Math.hypot(
        Math.max(stop.x, stage.offsetWidth - stop.x),
        // The window outgrows the stage once a phone hides its toolbars.
        Math.max(stop.y, stage.offsetHeight - stop.y, window.innerHeight - stop.y)
      );
      flood({ ...stop, r: lerp(stop.r, reach + 4, flooded ** 2.2) });
    },

    pose,

    rest(progress) {
      if (progress < SLIDE[1]) {
        const step = nearestStep(between(progress, ...SLIDE), LAST, REST);
        return Math.max(progress, SLIDE[0]) === SLIDE[0] ? progress : lerp(...SLIDE, step);
      }
      return progress > LEAP[0] && progress < LEAP[1] ? nearest(progress, LEAP) : progress;
    },

    // The way back goes on after the scrolling has stopped.
    tick() {
      if (!isReturning) return false;
      isReturning = Math.abs(thumb.value - scrolledTo) > 0.02;
      player.setLevel(Math.round(isReturning ? thumb.value : scrolledTo));
      return true;
    },
  };
}
