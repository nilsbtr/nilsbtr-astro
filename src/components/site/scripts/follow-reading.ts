/** Where one is taken to be reading, as a share of the window's height. */
const EYE_LEVEL = 0.35;

/**
 * Marks the link of the section being read in a navigation, and moves its dot
 * there. `onChange` hears about it, also right at the start.
 */
export function followReading(
  nav: HTMLElement,
  onChange?: (section: HTMLElement, link: HTMLAnchorElement) => void
) {
  const entries = Array.from(nav.querySelectorAll<HTMLAnchorElement>("a"), (link) => ({
    link,
    section: document.getElementById(decodeURIComponent(link.hash.slice(1)))!,
  }));
  let current: HTMLAnchorElement | null = null;
  let frame = 0;

  function update() {
    frame = 0;
    const line = window.innerHeight * EYE_LEVEL;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    const passed = entries.findLast(({ section }) => section.getBoundingClientRect().top <= line);
    const { link, section } = (atEnd ? entries.at(-1) : passed) ?? entries[0];
    if (link === current) return;

    current?.removeAttribute("aria-current");
    link.setAttribute("aria-current", "location");
    current = link;
    nav.style.setProperty("--dot-y", `${link.offsetTop + link.offsetHeight / 2}px`);
    nav.dataset.ready = "";
    onChange?.(section, link);
  }

  const schedule = () => (frame ||= requestAnimationFrame(update));
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", () => {
    current?.removeAttribute("aria-current");
    current = null;
    schedule();
  });
  update();
}
