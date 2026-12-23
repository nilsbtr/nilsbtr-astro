import { query } from "@/lib/motion/math";
import { wantsMotion } from "@/lib/motion/preference";

import { createHand } from "../hand";
import { onWake, whenSeen } from "../wake";
import { createMap } from "./map";
import { type Page, followTheme, letIn, onLayout, openPage } from "./page";
import { createPlayer } from "./player";

/** The pen needs this long to write the name, in milliseconds. */
const OPENING = 2000;

/**
 * The homepage itself, live in a small window, with a map beside it. It plays
 * by itself until somebody takes over.
 */
export function initThisSite(site: HTMLElement) {
  const frame = query<HTMLIFrameElement>(site, "[data-page]");
  const stage = query(site, "[data-window]");
  const play = query<HTMLButtonElement>(site, "[data-play]");
  const hand = createHand(site);

  let page: Page | null = null;
  let player: ReturnType<typeof createPlayer> | null = null;
  let isVisible = false;
  let isUsed = false;

  function use() {
    isUsed = true;
    site.dataset.isTouched = "";
    hand.leave();
    player?.setPlaying(false);
  }

  const map = createMap(site, {
    onUse: use,
    onDrag: (top) => page?.scrollTo(top),
    onPick(top) {
      if (wantsMotion() && isVisible) player?.travelTo(top);
      else page?.scrollTo(top);
    },
  });

  // Without motion the homepage has no dot that travels.
  if (!wantsMotion()) {
    query(site, "[data-map-hint]").textContent = "Drag the frame, or pick a stop.";
  }

  play.addEventListener("click", () => {
    const wasPlaying = player?.isPlaying;
    use();
    player?.setPlaying(!wasPlaying);
  });

  function fit() {
    const style = getComputedStyle(stage);
    const width = Number(style.getPropertyValue("--page-width"));
    const height = Number(style.getPropertyValue("--page-height"));
    map.setView({ width, height, isFlat: window.matchMedia("(width < 40rem)").matches });
    frame.style.transform = `scale(${stage.clientWidth / width})`;
  }
  new ResizeObserver(fit).observe(stage);

  let last = 0;
  let raf = 0;
  function tick(now: number) {
    player?.advance(Math.min(0.05, (now - last) / 1000));
    last = now;
    map.draw(player?.isPlaying ?? false);
    raf = isVisible ? requestAnimationFrame(tick) : 0;
  }
  new IntersectionObserver(
    ([entry]) => {
      isVisible = entry.isIntersecting;
      if (!isVisible || raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    },
    { threshold: 0.25 }
  ).observe(stage);

  // So that it is there when the dot is.
  const link = document.createElement("link");
  link.rel = "prefetch";
  link.href = "/";
  document.head.append(link);

  onWake(site, async () => {
    if (wantsMotion()) hand.arrive();
    fit();

    const canUse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const opened = await openPage(frame, canUse ? "mouse" : "nothing");
    followTheme(opened);
    if (canUse) letIn(opened, { stage, frame, onUse: use });
    else stage.addEventListener("click", () => play.click());
    site.dataset.ready = "";
    const written = new Promise((resolve) => setTimeout(resolve, OPENING));

    await onLayout(opened, () => map.lay(opened));
    page = opened;
    player = createPlayer(opened, {
      isInScene: map.isInScene,
      onChange(isPlaying) {
        play.toggleAttribute("data-is-playing", isPlaying);
        query(play, "[data-play-label]").textContent = isPlaying ? "Pause" : "Play";
      },
    });
    if (!wantsMotion()) return;

    // The dot goes over to the map, where it can be taken.
    map.draw(false);
    await hand.hop(map.dot, { wait: 120, duration: 560, height: 90 });
    hand.leave();
    site.dataset.hasDot = "";
    await Promise.all([written, whenSeen(stage)]);
    if (!isUsed) player.setPlaying(true);
  });
}
