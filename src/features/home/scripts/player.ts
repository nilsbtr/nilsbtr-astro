import { query } from "@/lib/motion/math";
import { wantsMotion } from "@/lib/motion/preference";

import { DETAILS } from "../details";
import { PIECE, PIECE_SECONDS } from "../piece";
import { startPiece, stopPiece } from "./sound";

const LAST = DETAILS.length - 1;
/** Without the last detail the bar moves in steps this long, in seconds. */
const JUMP = 1.6;

/**
 * The small player the details are added to. It really plays: the notes are
 * plucked in the browser, on the strings of the scene before.
 */
export function createPlayer(
  root: HTMLElement,
  {
    applyLevel = (player, level) => (player.dataset.level = String(level)),
    onToggle,
  }: {
    /** Puts the player into the state of a level. */
    applyLevel?: (player: HTMLElement, level: number) => void;
    onToggle?: () => void;
  } = {}
) {
  const player = query(root, "[data-player]");
  const play = query<HTMLButtonElement>(root, "[data-play]");
  const range = query<HTMLInputElement>(root, "[data-range]");
  const detail = query(root, "[data-detail]");
  const count = query(root, "[data-count]");
  // The loupe holds a second player, whose time runs along.
  const elapsed = root.querySelectorAll("[data-elapsed]");
  const bars = root.querySelectorAll<HTMLElement>("[data-progress]");
  const strings = Array.from(player.querySelectorAll("[data-cover-string]"));

  let level = LAST;
  let seconds = 7;
  let isPlaying = false;
  /** Shown on top of the time: seconds on the display, and a share of the bar. The time itself stays. */
  let extra = { count: 0, glide: 0 };
  let last = 0;
  let isRunning = false;

  function draw() {
    const at = Math.min(seconds + extra.count, PIECE_SECONDS);
    const time = Math.floor(at);
    const digits = `0${String(time).padStart(2, "0")}`;
    for (const { children } of elapsed) {
      for (let i = 0; i < children.length; i++) {
        if (children[i].textContent !== digits[i]) children[i].textContent = digits[i];
      }
    }
    const shown = level === LAST ? at : Math.floor(at / JUMP) * JUMP;
    const share = Math.min(1, shown / PIECE_SECONDS + extra.glide);
    for (const bar of bars) bar.style.transform = `scaleX(${share})`;
  }

  function strike(from: number, to: number) {
    if (!wantsMotion()) return;
    for (const note of PIECE) {
      if (note.time < from || note.time >= to) continue;
      strings[note.string]?.animate(
        [
          { transform: "none", background: "var(--dot)" },
          { transform: "translateY(1.6px)" },
          { transform: "translateY(-1.2px)" },
          { transform: "none" },
        ],
        { duration: 420, easing: "ease-out" }
      );
    }
  }

  function frame(now: number) {
    const passed = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (!isPlaying) {
      isRunning = false;
      return;
    }

    const before = seconds;
    seconds += passed;
    strike(before, seconds);
    if (seconds >= PIECE_SECONDS) {
      seconds = 0;
      startPiece(0);
    }
    draw();
    requestAnimationFrame(frame);
  }

  function run() {
    last = performance.now();
    if (isRunning) return;
    isRunning = true;
    requestAnimationFrame(frame);
  }

  function setPlaying(next: boolean) {
    if (next === isPlaying) return;
    isPlaying = next;
    onToggle?.();
    play.setAttribute("aria-pressed", String(next));
    play.setAttribute("aria-label", next ? "Pause" : "Play");
    if (!next) return stopPiece();
    if ("AudioContext" in window) startPiece(seconds);
    run();
  }

  play.addEventListener("click", () => setPlaying(!isPlaying));
  // Out of sight, out of earshot.
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) setPlaying(false);
  }).observe(player);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) setPlaying(false);
  });

  return {
    range,
    player,
    get level() {
      return level;
    },
    get isPlaying() {
      return isPlaying;
    },
    showExtra(next: { count: number; glide: number }) {
      extra = next;
      draw();
    },
    /** Presses the button without pressing it. */
    showPress() {
      play.animate({ scale: [1, 0.9, 1] }, { duration: 420, delay: 120, easing: "ease-in-out" });
    },
    /** `moveRange` is off while someone holds the slider, which then knows better. */
    setLevel(next: number, moveRange = true) {
      if (moveRange && range.valueAsNumber !== next) range.value = String(next);
      if (next === level) return;
      level = next;
      applyLevel(player, level);
      detail.textContent = DETAILS[level];
      count.textContent = String(level);
      range.setAttribute("aria-valuetext", `${level} of ${LAST}: ${DETAILS[level]}`);
      draw();
    },
  };
}
