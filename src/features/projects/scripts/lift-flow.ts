import { query } from "@/lib/motion/math";
import { wantsMotion } from "@/lib/motion/preference";

import { type Lifted, beatsRecord, drawBar, formatClock, formatKg, volumeOf } from "../lift-flow";
import { createHand } from "./hand";
import { onWake, whenSeen } from "./wake";

type SetRow = {
  row: HTMLElement;
  kg: HTMLInputElement;
  reps: HTMLInputElement;
  check: HTMLButtonElement;
};

/** What was typed, or else what the app suggests. */
const valueOf = (input: HTMLInputElement) =>
  Number((input.value || input.placeholder).replace(",", ".")) || 0;

const lifted = ({ kg, reps }: SetRow): Lifted => ({ kg: valueOf(kg), reps: valueOf(reps) });

const isDone = ({ check }: SetRow) => check.getAttribute("aria-pressed") === "true";

/**
 * The workout screen of Lift Flow in small. Checking off a set starts the rest
 * and moves the plates on to the next one, a finished exercise folds up, and
 * whatever beats the records gets its trophy.
 */
export function initLiftFlow(phones: HTMLElement) {
  const screen = query(phones, ".screen");
  const cards = query(phones, "[data-cards]");
  const rest = query(phones, ".rest");
  const restLine = query(phones, "[data-rest-line]");
  const restTime = query(phones, "[data-rest-time]");
  const summary = query(phones, "[data-summary]");
  const workout = [query(phones, ".appbar"), cards];
  const say = query(phones, "[data-say]");
  const put = (name: string, text: string | number) => {
    query(phones, `[data-${name}]`).textContent = String(text);
  };

  const exercises = Array.from(phones.querySelectorAll<HTMLElement>("[data-exercise]"), (card) => ({
    card,
    heaviest: Number(card.dataset.heaviest),
    best: Number(card.dataset.best),
    seconds: Number(card.dataset.restSeconds),
    sets: Array.from(card.querySelectorAll<HTMLElement>("[data-set]"), (row): SetRow => ({
      row,
      kg: query(row, "[data-kg]"),
      reps: query(row, "[data-reps]"),
      check: query(row, "[data-check]"),
    })),
  }));
  type Entry = (typeof exercises)[number];
  const all = exercises.flatMap(({ sets }) => sets);
  let startedAt = Date.now();

  const isRecord = ({ heaviest, best, sets }: Entry) =>
    sets.some((set) => isDone(set) && beatsRecord({ heaviest, best }, lifted(set)));

  /** Puts the plates for the next set on the bar. */
  function showNext({ card, sets }: Entry) {
    const index = sets.findIndex((set) => !isDone(set));
    query(card, "[data-next]").hidden = index < 0;
    if (index < 0) return;
    const kg = valueOf(sets[index].kg);
    const bar = query<SVGSVGElement>(card, "[data-bar]");
    query(card, "[data-next-set]").textContent = String(index + 1);
    query(card, "[data-next-kg]").textContent = formatKg(kg);
    if (bar.dataset.kg === String(kg)) return;
    bar.dataset.kg = String(kg);
    const { width, height, drawing } = drawBar(Math.min(kg, 300));
    bar.setAttribute("viewBox", `0 0 ${width} ${height}`);
    bar.innerHTML = drawing;
  }

  let endsAt = 0;
  let total = 1;
  let timer = 0;

  function drawRest() {
    const left = Math.max(0, endsAt - Date.now());
    restTime.textContent = formatClock(Math.ceil(left / 1000));
    if (left === 0) stopRest();
  }

  /** The line above the countdown shrinks by itself; only the digits need a timer. */
  function runRest(milliseconds: number, of: number) {
    endsAt = Date.now() + milliseconds;
    total = of;
    screen.dataset.resting = "";
    rest.inert = false;
    for (const animation of restLine.getAnimations()) animation.cancel();
    restLine.animate(
      { transform: [`scaleX(${milliseconds / of})`, "scaleX(0)"] },
      { duration: milliseconds, fill: "forwards" }
    );
    window.clearInterval(timer);
    timer = window.setInterval(drawRest, 250);
    drawRest();
  }

  function stopRest() {
    window.clearInterval(timer);
    delete screen.dataset.resting;
    rest.inert = true;
  }

  function changeRest(seconds: number) {
    const left = endsAt - Date.now() + seconds * 1000;
    if (left <= 0) stopRest();
    else runRest(left, Math.max(total, left));
  }

  /** To correct a set of an exercise that has folded up. */
  function setReopened({ card }: Entry, isOpen: boolean) {
    card.toggleAttribute("data-reopened", isOpen);
    query(card, "[data-reopen]").setAttribute("aria-expanded", String(isOpen));
  }

  function draw(entry: Entry) {
    const { card, sets } = entry;
    const isComplete = sets.every(isDone);
    if (isComplete) {
      const list = sets.map(({ kg, reps }) => `${formatKg(valueOf(kg))} × ${valueOf(reps)}`);
      query(card, "[data-done-sets]").textContent = `${sets.length} sets done · ${list.join(", ")}`;
      const beaten = isRecord(entry);
      query(card, "[data-trophy]").hidden = !beaten;
      if (card.dataset.complete === undefined) {
        say.textContent = `${card.getAttribute("aria-label")} done${beaten ? ", with a new record" : ""}.`;
      }
    }
    card.toggleAttribute("data-complete", isComplete);
    if (!isComplete) setReopened(entry, false);
    showNext(entry);
    put("count", all.filter(isDone).length);
    put("minutes", Math.floor((Date.now() - startedAt) / 60_000));
  }

  function toggle(entry: Entry, set: SetRow, done = !isDone(set)) {
    set.check.setAttribute("aria-pressed", String(done));
    set.row.toggleAttribute("data-is-done", done);
    draw(entry);
    if (done) {
      runRest(entry.seconds * 1000, entry.seconds * 1000);
      // The finished exercise takes its buttons with it.
      if (entry.card.dataset.complete !== undefined && set.row.contains(document.activeElement)) {
        const next = all.find((other) => !isDone(other))?.check ?? query(phones, "[data-finish]");
        next.focus({ preventScroll: true });
      }
    } else {
      stopRest();
    }
  }

  function finish() {
    const done = all.filter(isDone);
    const records = exercises.filter(isRecord).length;
    const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    put("sum-time", seconds < 60 ? `${seconds} s` : `${Math.round(seconds / 60)} min`);
    put("sum-sets", done.length);
    put("sum-volume", Math.round(volumeOf(done.map(lifted))).toLocaleString("en-US"));
    put("records", records ? `${records} new ${records === 1 ? "record" : "records"}` : "");
    query(phones, "[data-burst]").toggleAttribute("data-is-record", records > 0);
    stopRest();
    for (const part of workout) part.inert = true;
    summary.inert = false;
    summary.dataset.open = "";
    query(summary, "[data-again]").focus({ preventScroll: true });
  }

  function startAgain() {
    startedAt = Date.now();
    delete summary.dataset.open;
    summary.inert = true;
    for (const part of workout) part.inert = false;
    for (const entry of exercises) {
      for (const set of entry.sets) {
        set.kg.value = set.reps.value = "";
        set.check.setAttribute("aria-pressed", "false");
        set.row.removeAttribute("data-is-done");
      }
      draw(entry);
    }
    cards.scrollTo({ top: 0, behavior: "smooth" });
    query(phones, "[data-finish]").focus({ preventScroll: true });
  }

  const stopHinting = () => {
    phones.dataset.isUsed = "";
    phones.querySelector("[data-hint]")?.removeAttribute("data-hint");
  };

  for (const entry of exercises) {
    query(entry.card, "[data-reopen]").addEventListener("click", () => {
      setReopened(entry, entry.card.dataset.reopened === undefined);
    });
    for (const set of entry.sets) {
      set.check.addEventListener("click", () => {
        stopHinting();
        toggle(entry, set);
      });
      for (const input of [set.kg, set.reps]) {
        input.addEventListener("input", () => {
          stopHinting();
          draw(entry);
        });
        input.addEventListener("keydown", (event) => {
          if (event.key === "Enter" && !isDone(set)) toggle(entry, set, true);
        });
      }
    }
  }
  for (const button of phones.querySelectorAll<HTMLElement>("[data-rest-add]")) {
    button.addEventListener("click", () => changeRest(Number(button.dataset.restAdd)));
  }
  query(phones, "[data-rest-skip]").addEventListener("click", stopRest);
  query(phones, "[data-finish]").addEventListener("click", () => {
    stopHinting();
    finish();
  });
  query(phones, "[data-again]").addEventListener("click", startAgain);

  // The list scrolls for whoever uses it, and gives the page back once they are elsewhere.
  let usedAt = 0;
  cards.addEventListener("click", () => {
    cards.dataset.inUse = "";
    usedAt = window.scrollY;
  });
  phones.addEventListener("pointerleave", ({ pointerType }) => {
    if (pointerType === "mouse") delete cards.dataset.inUse;
  });
  document.addEventListener("pointerdown", ({ target }) => {
    if (!phones.contains(target as Node)) delete cards.dataset.inUse;
  });
  // At its end the list hands a swipe on to the page, which is no reason to let go of it yet.
  const hasMovedOn = () => Math.abs(window.scrollY - usedAt) > 80;
  const letGo = () => {
    if (cards.dataset.inUse !== undefined && hasMovedOn()) delete cards.dataset.inUse;
  };
  window.addEventListener("scroll", letGo, { passive: true });

  const hand = createHand(phones);

  // The dot checks off the first set itself and points at the second.
  onWake(phones, async () => {
    startedAt = Date.now();
    if (!wantsMotion()) return;
    hand.arrive();
    await whenSeen(query(phones, ".main"));
    const [first, second] = exercises[0].sets;
    if (!(await hand.hop(first.check, { wait: 320, duration: 440, height: 60 }))) return;
    toggle(exercises[0], first, true);
    await hand.stepAside(-34, -18);
    if (!(await hand.hop(second.check, { wait: 420, duration: 340, height: 20 }))) return;
    await hand.stepAside(-26, -14);
    if (!hand.isUsed) second.check.dataset.hint = "";
    hand.leave();
  });
}
