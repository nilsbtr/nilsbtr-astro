import { followReading } from "@/components/site/scripts/follow-reading";
import { query } from "@/lib/motion/math";
import { wantsMotion } from "@/lib/motion/preference";

/** Shows a logo beside the list: that of the language read about, or of the tool someone points at. */
function createShowcase(root: HTMLElement) {
  const showcase = query(root, "[data-showcase]");
  let shown: Element | null = null;
  let resting: Element | null = null;

  function show(tool: Element | null) {
    // Initials are not worth showing large.
    const mark = tool?.querySelector("svg:has(path)") ?? null;
    if (mark === shown) return;
    shown = mark;

    const [previous] = showcase.children;
    if (previous) {
      const leaving = previous.animate({ opacity: 0 }, { duration: wantsMotion() ? 160 : 0 });
      leaving.onfinish = () => previous.remove();
    }
    if (!mark) return;
    const logo = mark.cloneNode(true) as SVGElement;
    logo.removeAttribute("class");
    showcase.prepend(logo);
    if (!wantsMotion()) return;
    logo.animate(
      { scale: [0.92, 1], opacity: [0, 1] },
      { duration: 220, easing: "cubic-bezier(0.33, 1, 0.68, 1)" }
    );
  }

  const toolAt = (target: EventTarget | null) =>
    target instanceof Element ? target.closest("[data-tool]") : null;
  root.addEventListener("pointerover", ({ target }) => show(toolAt(target) ?? resting));
  root.addEventListener("focusin", ({ target }) => show(toolAt(target) ?? resting));
  root.addEventListener("pointerleave", () => show(resting));
  root.addEventListener("focusout", ({ relatedTarget }) => {
    if (!toolAt(relatedTarget)) show(resting);
  });

  return (section: HTMLElement) => {
    resting = section.querySelector("h2 [data-tool]");
    show(resting);
  };
}

/** On small screens the list scrolls sideways; keeps the current link in sight. */
function keepInSight(link: HTMLAnchorElement) {
  const list = link.closest("ul")!;
  if (list.scrollWidth <= list.clientWidth) return;
  list.scrollTo({ left: link.offsetLeft - 24, behavior: wantsMotion() ? "smooth" : "instant" });
}

/** Tells the navigation once it sticks to the window. */
function watchSticking(nav: HTMLElement) {
  const update = () => {
    const { top } = nav.getBoundingClientRect();
    nav.toggleAttribute("data-stuck", top > nav.parentElement!.getBoundingClientRect().top + 1);
  };
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}

export function initStack() {
  const root = document.querySelector<HTMLElement>("[data-stack]");
  if (!root) return;
  const nav = query(root, "[data-reading-nav]");
  const showLogoOf = createShowcase(root);
  watchSticking(nav);
  followReading(nav, (section, link) => {
    showLogoOf(section);
    keepInSight(link);
  });
}
