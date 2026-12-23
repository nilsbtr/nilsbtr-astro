import { clamp, query } from "@/lib/motion/math";

import type { Page } from "./page";

const SVG_NS = "http://www.w3.org/2000/svg";

/** How far into a scene it has the most to show, as a share of its way. */
const HIGHLIGHT = 0.47;

/** The window the homepage believes to be in, and how the map lies beside it. */
export type View = {
  width: number;
  height: number;
  /** On phones the map is a straight line from left to right. */
  isFlat: boolean;
};

type Handlers = {
  /** Someone takes over, whatever they do next. */
  onUse: () => void;
  /** They drag the page along, or press somewhere. */
  onDrag: (top: number) => void;
  /** They pick a stop. */
  onPick: (top: number) => void;
};

/**
 * A map of the homepage: the line the dot draws across all of it, the dot
 * wherever it really is, and the stops to pick from.
 */
export function createMap(site: HTMLElement, { onUse, onDrag, onPick }: Handlers) {
  const map = query(site, "[data-map]");
  const route = query<SVGSVGElement>(site, "[data-route]");
  const here = query(site, "[data-here]");
  const dot = query(site, "[data-map-dot]");
  const position = query<HTMLInputElement>(site, "[data-position]");
  const now = query<HTMLSelectElement>(site, "[data-now]");
  const stops = Array.from(site.querySelectorAll<HTMLElement>("[data-stop]"), (element) => ({
    element,
    button: query(element, "button"),
    id: element.dataset.stop ?? "",
    /** Where the section comes into view, and where it is at its best. */
    from: 0,
    top: 0,
  }));

  let page: Page | null = null;
  let view: View = { width: 0, height: 0, isFlat: false };
  let shown: (typeof stops)[number] | null = null;
  /** From where to where the page stands still while something happens. */
  let scenes: { from: number; to: number }[] = [];
  /** Where the line ends. By then the dot has become the page. */
  let end = { x: 0, y: 0 };

  function drawLine(lines: readonly string[], height: number) {
    route.setAttribute("viewBox", `0 0 ${view.width} ${height}`);
    route.replaceChildren();
    const add = (d: string, isScene: boolean) => {
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", d);
      path.toggleAttribute("data-is-scene", isScene);
      route.append(path);
      return path;
    };
    let last: DOMPoint | null = null;
    for (const line of lines) {
      const leg = add(line, false);
      const { x, y } = leg.getPointAtLength(0);
      // In a scene the dot draws no line, as it is busy there.
      if (last) {
        const middle = (last.y + y) / 2;
        add(`M${last.x} ${last.y}C${last.x} ${middle} ${x} ${middle} ${x} ${y}`, true);
      }
      last = leg.getPointAtLength(leg.getTotalLength());
    }
    if (!last) return add(`M${view.width / 2} 0V${height}`, true);
    end = { x: last.x, y: height - view.height / 2 };
    add(`M${last.x} ${last.y}V${end.y}`, true);
  }

  /** Copies the line from the page, and finds out where its sections are. */
  function lay(next: Page) {
    page = next;
    const { height, reach } = page;
    drawLine(page.window.miniature?.lines ?? [], height);
    scenes = [];
    for (const stop of stops) {
      const section = page.document.getElementById(stop.id);
      if (stop.id === "end") stop.top = reach;
      else if (section) {
        stop.top = section.offsetTop + (section.offsetHeight - view.height) * HIGHLIGHT;
      }
      stop.from = Math.min(stop.top, (section ? section.offsetTop : reach) - view.height / 2);
      // The labels are where the reader is by then, not where the section starts.
      const at = view.isFlat
        ? clamp(stop.top / reach)
        : clamp((stop.top + view.height / 2) / height, 0.02, 0.98);
      stop.element.style.setProperty("--at", `${at * 100}%`);
      if (!section) continue;
      scenes.push({
        from: section.offsetTop - view.height * 0.15,
        to: section.offsetTop + section.offsetHeight - view.height,
      });
    }
    here.style.height = `${(view.height / height) * 100}%`;
  }

  function markStop(scrolled: number) {
    const current = stops.findLast(({ from }) => scrolled >= from) ?? stops[0];
    if (current === shown) return current;
    shown?.element.removeAttribute("data-is-current");
    shown?.button.removeAttribute("aria-current");
    current.element.setAttribute("data-is-current", "");
    current.button.setAttribute("aria-current", "true");
    position.setAttribute("aria-valuetext", current.button.textContent.trim());
    now.value = current.id;
    shown = current;
    return current;
  }

  /** Shows where the page is. While it plays, the slider follows even if it has the focus. */
  function draw(isPlaying: boolean) {
    if (!page) return;
    const { scrolled, reach, height } = page;
    const share = map.clientHeight / height;
    const along = scrolled / Math.max(1, reach);
    here.style.transform = `translateY(${scrolled * share}px)`;
    if (document.activeElement !== position || isPlaying) {
      position.value = String(Math.round(along * 1000));
    }
    const current = markStop(scrolled);

    if (view.isFlat) {
      dot.style.transform = `translateX(${along * map.clientWidth}px)`;
      site.toggleAttribute("data-is-full", scrolled >= reach - 2);
      return;
    }

    const real = page.window.miniature?.dot;
    site.toggleAttribute("data-is-full", !real && current.id === "end");
    const { x, y } = real ?? { x: end.x, y: end.y - scrolled };
    const { width } = route.getBoundingClientRect();
    dot.style.transform = `translate(${(x / view.width) * width}px, ${clamp(scrolled + y, 0, height) * share}px)`;
  }

  let isPressed = false;

  /**
   * Whoever takes the dot, or the part of the page around it, moves both along.
   * A press anywhere else on the map goes there.
   */
  position.addEventListener("pointerdown", (event) => {
    if (!page || event.button !== 0) return;
    const { isFlat } = view;
    const inner = page;
    const along = ({ clientX, clientY }: PointerEvent) => (isFlat ? clientX : clientY);
    const share = isFlat ? map.clientWidth / inner.reach : map.clientHeight / inner.height;
    const taken = (isFlat ? dot : here).getBoundingClientRect();
    const [first, last] = isFlat ? [taken.left, taken.right] : [taken.top, taken.bottom];
    const isTaken = along(event) >= first - 10 && along(event) <= last + 10;
    const { left, top } = map.getBoundingClientRect();
    const ahead = isFlat ? 0 : view.height / 2;
    const pressed = (along(event) - (isFlat ? left : top)) / share - ahead;
    let grip = 0;
    let hasStarted = false;
    const start = () => {
      hasStarted = true;
      onUse();
      if (!isTaken) onDrag(pressed);
      grip = along(event) - inner.scrolled * share;
    };
    const drag = (moved: PointerEvent) => {
      if (!hasStarted && Math.abs(along(moved) - along(event)) < 4) return;
      if (!hasStarted) start();
      onDrag((along(moved) - grip) / share);
    };
    const release = () => {
      if (!hasStarted) start();
    };
    // On a phone this may as well be the beginning of a swipe down the page.
    if (event.pointerType === "mouse" || !isFlat) start();
    event.preventDefault();
    isPressed = true;
    position.setPointerCapture(event.pointerId);
    position.addEventListener("pointermove", drag);
    position.addEventListener("pointerup", release);
    position.addEventListener(
      "lostpointercapture",
      () => {
        isPressed = false;
        position.removeEventListener("pointermove", drag);
        position.removeEventListener("pointerup", release);
      },
      { once: true }
    );
  });

  // From the keyboard. Some browsers also move the slider under a finger, see above for that.
  position.addEventListener("input", () => {
    if (isPressed || !page) return;
    onUse();
    onDrag((Number(position.value) / 1000) * page.reach);
  });
  now.addEventListener("pointerdown", onUse);
  now.addEventListener("change", () => {
    onUse();
    onPick(stops.find(({ id }) => id === now.value)?.top ?? 0);
  });
  for (const stop of stops) {
    stop.button.addEventListener("click", () => {
      onUse();
      onPick(stop.top);
    });
  }

  return {
    dot,
    lay,
    draw,
    isInScene: (top: number) => scenes.some(({ from, to }) => top >= from && top < to),
    setView(next: View) {
      view = next;
      position.setAttribute("aria-orientation", next.isFlat ? "horizontal" : "vertical");
    },
  };
}
