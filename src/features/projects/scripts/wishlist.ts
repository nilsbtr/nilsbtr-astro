import { query } from "@/lib/motion/math";
import { wantsMotion } from "@/lib/motion/preference";

import {
  COLUMNS,
  FIRST_PICKS,
  type Picks,
  countCopies,
  describePicks,
  describeWish,
  fits,
} from "../wishlist";
import { createHand } from "./hand";
import { onLeave, onWake, whenSeen } from "./wake";

type Point = { x: number; y: number };

const random = (count: number) => Math.floor(Math.random() * count);

/** After this many copies without luck in a row, the next one fits. The game is not that kind. */
const PATIENCE = 2;

/** A line along straight pieces, with its corners rounded. */
function rounded(points: Point[], radius: number) {
  let path = `M${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [before, corner, after] = [points[i - 1], points[i], points[i + 1]];
    const toward = (to: Point) => {
      const length = Math.hypot(to.x - corner.x, to.y - corner.y) || 1;
      const share = Math.min(radius, length / 2) / length;
      return `${corner.x + (to.x - corner.x) * share} ${corner.y + (to.y - corner.y) * share}`;
    };
    path += `L${toward(before)}Q${corner.x} ${corner.y} ${toward(after)}`;
  }
  const end = points.at(-1) as Point;
  return `${path}L${end.x} ${end.y}`;
}

/**
 * The board of the wishlist editor in small: pick perks, let a copy drop, and
 * see whether it is one you asked for.
 */
export function initWishlist(editor: HTMLElement) {
  const board = query(editor, "[data-columns]");
  const trace = query<SVGSVGElement>(editor, "[data-trace]");
  const lines = Array.from(trace.querySelectorAll("path"));
  const light = query<SVGPathElement>(trace, ".trace-light");
  const ends = query<SVGGElement>(trace, ".trace-ends");
  const logo = query<SVGSVGElement>(editor, "[data-logo]");
  const lights = Array.from(logo.querySelectorAll("[data-light]"));
  const verdict = query(editor, "[data-verdict]");
  const reason = query(editor, "[data-reason]");
  const dropButton = query<HTMLButtonElement>(editor, "[data-drop]");
  const reels = Array.from(editor.querySelectorAll<HTMLElement>("[data-reel]"));
  const columns = Array.from(board.querySelectorAll<HTMLElement>("[data-column]"), (element) => ({
    element,
    asked: query(element, "[data-asked]"),
    list: query(element, "ul"),
    perks: Array.from(element.querySelectorAll<HTMLButtonElement>("[data-perk]")),
  }));

  const picks: Picks = FIRST_PICKS.map((picked) => [...picked]);
  /** The latest copy, and the one the board shows: none once the wish has changed. */
  let copy: number[] | null = null;
  let dropped: number[] | null = null;
  let misses = 0;

  /** Joins one perk per column, around those that have none. */
  function drawTrace(stops: (number | undefined)[]) {
    const origin = board.getBoundingClientRect();
    const boxes = columns.map(({ perks, list }, index) => {
      const perk = perks[stops[index] ?? 0].getBoundingClientRect();
      const { bottom } = list.getBoundingClientRect();
      return {
        left: perk.left - origin.left,
        right: perk.right - origin.left,
        y: perk.top - origin.top + perk.height / 2,
        bottom: bottom - origin.top,
        isStop: stops[index] !== undefined,
      };
    });
    const joined = boxes.filter((box) => box.isStop);
    const reach = boxes[1].left - boxes[0].right;
    let path = "";
    const dots: Point[] = [];
    for (let i = 1; i < joined.length; i++) {
      const [from, to] = [joined[i - 1], joined[i]];
      const start = { x: from.right, y: from.y };
      const end = { x: to.left, y: to.y };
      const out = start.x + reach / 2;
      const into = end.x - reach / 2;
      const isNext = into - out < 1;
      const below = Math.max(...boxes.map((box) => box.bottom)) + 6;
      const points = isNext
        ? [start, { x: out, y: start.y }, { x: out, y: end.y }, end]
        : [
            start,
            { x: out, y: start.y },
            { x: out, y: below },
            { x: into, y: below },
            { x: into, y: end.y },
            end,
          ];
      path += rounded(points, Math.min(7, reach / 2 - 1));
      dots.push(start, end);
    }
    for (const line of lines) line.setAttribute("d", path);
    ends.innerHTML = dots
      .map(({ x, y }) => `<circle cx="${x}" cy="${y}" r="${Math.min(3, reach / 5)}"/>`)
      .join("");
  }

  const redraw = () => drawTrace(dropped ?? picks.map(([first]) => first));

  /** Sends a light along the line. */
  function runLight(duration = 700) {
    if (!wantsMotion()) return;
    light.animate(
      { strokeDashoffset: [0.13, -1.1] },
      { duration, easing: "cubic-bezier(0.4, 0, 0.3, 1)" }
    );
  }

  function forgetDrop() {
    dropped = null;
    delete board.dataset.dropped;
    delete trace.dataset.look;
    delete logo.dataset.isMatch;
    for (const element of lights) element.removeAttribute("data-is-lit");
    for (const { perks } of columns) for (const perk of perks) delete perk.dataset.has;
  }

  function showPicks() {
    columns.forEach(({ asked, perks }, column) => {
      const picked = picks[column];
      asked.textContent = describePicks(picked.length);
      asked.classList.toggle("asked", picked.length > 0);
      perks.forEach((perk, index) => {
        const rank = picked.indexOf(index) + 1;
        perk.setAttribute("aria-pressed", String(rank > 0));
        for (const element of [perk, query(perk, ".socket")]) {
          if (rank) element.dataset.rank = String(rank);
          else delete element.dataset.rank;
        }
      });
    });
    query(editor!, "[data-wish]").textContent = describeWish(picks);
    redraw();
  }

  function toggle(column: number, perk: number) {
    const picked = picks[column];
    const at = picked.indexOf(perk);
    const button = columns[column].perks[perk];
    if (at >= 0) {
      picked.splice(at, 1);
    } else {
      picked.push(perk);
      button.dataset.isNew = "";
      window.setTimeout(() => delete button.dataset.isNew, 450);
    }
    forgetDrop();
    showPicks();
    // The copy is still there, and may fit the new wish or no longer do so.
    if (copy) judge(copy);
    if (at < 0) runLight();
  }

  /** Perks run by until one stops in the window. */
  async function spin(reel: HTMLElement, column: number, perk: number) {
    const { perks } = COLUMNS[column];
    const strip = query(reel, "[data-strip]");
    const count = 10 + column * 4;
    const passing = Array.from(
      { length: count },
      (_, i) => perks[(perk + i * 2 + 1) % perks.length]
    );
    strip.replaceChildren(
      ...[perks[perk], ...passing].map((name) => {
        const item = document.createElement("span");
        item.textContent = name;
        return item;
      })
    );
    // Only the first one is there to be read out.
    for (const item of Array.from(strip.children).slice(1))
      item.setAttribute("aria-hidden", "true");
    delete reel.dataset.fits;
    query(reel, "[data-outcome]").textContent = "\u00a0";
    if (!wantsMotion()) return;
    reel.dataset.isSpinning = "";
    await strip.animate(
      { transform: [`translateY(${-100 * (count / (count + 1))}%)`, "translateY(0)"] },
      { duration: 640 + column * 220, easing: "cubic-bezier(0.16, 0.7, 0.25, 1)" }
    ).finished;
    delete reel.dataset.isSpinning;
  }

  /** Says about a column of the copy whether it is what the wish asks for. */
  function judgeColumn(column: number, perk: number) {
    const isAsked = picks[column].length > 0;
    const doesFit = fits(picks[column], perk);
    reels[column].dataset.fits = String(doesFit && isAsked);
    query(reels[column], "[data-outcome]").textContent = !isAsked
      ? "Any is fine"
      : doesFit
        ? "Fits"
        : "Not wanted";
    lights[column].toggleAttribute("data-is-lit", doesFit);
  }

  function admit() {
    const { all, fitting } = countCopies(picks);
    return ` I helped: with these perks, ${fitting} of ${all} copies ${fitting === 1 ? "fits" : "fit"}.`;
  }

  function judge(perks: number[], isHelped = false) {
    perks.forEach((perk, column) => judgeColumn(column, perk));
    const isMatch = perks.every((perk, column) => fits(picks[column], perk));
    logo.toggleAttribute("data-is-match", isMatch);
    verdict.textContent = isMatch ? "Thumbs-up in DIM" : "No mark in DIM";
    reason.textContent = isMatch
      ? `This copy has what you asked for.${isHelped ? admit() : ""}`
      : "This copy misses something you asked for.";
    return isMatch;
  }

  let dropping: Promise<void> | null = null;

  /** Nobody has to wait for the reels to change the wish. */
  function stopReels() {
    for (const reel of reels) {
      for (const animation of query(reel, "[data-strip]").getAnimations()) animation.finish();
    }
  }

  function drop(mustFit = false) {
    dropping ??= dropCopy(mustFit).finally(() => (dropping = null));
  }

  async function dropCopy(mustFit: boolean) {
    dropButton.setAttribute("aria-disabled", "true");
    forgetDrop();
    redraw();

    const isLucky = mustFit || misses >= PATIENCE;
    const next = picks.map((picked, column) =>
      isLucky && picked.length
        ? picked[random(picked.length)]
        : random(COLUMNS[column].perks.length)
    );
    verdict.textContent = "Dropping a copy";
    reason.textContent = "Every column gets a random perk.";

    await Promise.all(
      next.map(async (perk, column) => {
        await spin(reels[column], column, perk);
        // One column after the other, as its reel stops.
        judgeColumn(column, perk);
        columns[column].perks[perk].dataset.has = "";
      })
    );

    copy = next;
    dropped = next;
    const { all, fitting } = countCopies(picks);
    const isMatch = judge(next, isLucky && fitting < all);
    misses = isMatch ? 0 : misses + 1;
    board.dataset.dropped = "";
    trace.dataset.look = isMatch ? "good" : "none";
    dropButton.textContent = "Drop again";
    redraw();
    if (isMatch) runLight(900);
    dropButton.removeAttribute("aria-disabled");
  }

  columns.forEach(({ perks }, column) => {
    perks.forEach((perk, index) => {
      perk.addEventListener("click", async () => {
        stopReels();
        await dropping;
        toggle(column, index);
      });
    });
  });
  dropButton.addEventListener("click", () => drop());

  // With motion the dot picks them, see below.
  const wanted = picks.map((picked) => [...picked]);
  if (wantsMotion()) {
    for (const picked of picks) picked.length = 0;
    showPicks();
  }

  const hand = createHand(editor);

  // Also reports the size once at the start, and again when the fonts arrive.
  new ResizeObserver(redraw).observe(board);

  const stops = wanted.flatMap((picked, column) => picked.map((perk) => ({ column, perk })));
  const pick = ({ column, perk }: (typeof stops)[number]) => {
    if (!picks[column].includes(perk)) toggle(column, perk);
  };

  // The dot lights one socket after the other and presses the button. That copy has them all.
  onWake(editor, async () => {
    if (!wantsMotion()) return;
    hand.arrive();
    // Whoever scrolls on in the middle of it still leaves a whole wish behind.
    onLeave(editor, () => {
      if (!hand.isUsed) stops.forEach(pick);
    });
    await whenSeen(query(editor, ".board"));
    for (const [index, stop] of stops.entries()) {
      const socket = query(columns[stop.column].perks[stop.perk], ".socket");
      const how =
        index === 0
          ? { wait: 240, duration: 420, height: 70 }
          : { wait: 90, duration: 270, height: 28 };
      if (!(await hand.hop(socket, how))) return;
      pick(stop);
    }
    // What comes out of it is below, and on a phone that may still be out of sight.
    await whenSeen(query(editor, "[data-reels]"));
    if (!(await hand.hop(dropButton, { wait: 260, duration: 380, height: 60 }))) return;
    dropButton.dataset.isPressed = "";
    window.setTimeout(() => delete dropButton.dataset.isPressed, 160);
    hand.leave();
    drop(true);
  });
}
