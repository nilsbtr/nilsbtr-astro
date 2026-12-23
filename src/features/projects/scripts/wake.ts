/**
 * Exhibits sleep until the dot reaches them. `tour.ts` announces that with an
 * event on the project; without motion, a project wakes up by coming into view.
 */
const WAKE = "projectwake";
/** The dot goes on to the next one. */
const LEAVE = "projectleave";

export const wake = (project: HTMLElement) => {
  if (project.dataset.hasWoken !== undefined) return;
  project.dataset.hasWoken = "";
  project.dispatchEvent(new Event(WAKE));
};

/** Starts an exhibit a window's height before it comes into view, or once someone gets there with the keyboard. */
export function onApproach(selector: string, start: (exhibit: HTMLElement) => Promise<void>) {
  const exhibit = document.querySelector<HTMLElement>(selector);
  if (!exhibit) return;
  const approach = () => {
    observer.disconnect();
    exhibit.removeEventListener("focusin", approach);
    void start(exhibit);
  };
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) approach();
    },
    { rootMargin: "100%" }
  );
  observer.observe(exhibit);
  exhibit.addEventListener("focusin", approach);
}

export function onWake(exhibit: HTMLElement, start: () => void) {
  const project = exhibit.closest<HTMLElement>("[data-project]");
  if (!project) return;
  if (project.dataset.hasWoken !== undefined) start();
  else project.addEventListener(WAKE, start, { once: true });
}

export const leave = (project: HTMLElement) => project.dispatchEvent(new Event(LEAVE));

export function onLeave(exhibit: HTMLElement, stop: () => void) {
  exhibit.closest("[data-project]")?.addEventListener(LEAVE, stop, { once: true });
}

/** For what must not be missed: resolves once most of the element has been in the window for a moment. */
export function whenSeen(element: HTMLElement) {
  return new Promise<void>((resolve) => {
    let timer = 0;
    const observer = new IntersectionObserver(
      ([{ boundingClientRect, intersectionRect }]) => {
        const most = Math.min(boundingClientRect.height, window.innerHeight) * 0.6;
        window.clearTimeout(timer);
        if (intersectionRect.height < most) return;
        timer = window.setTimeout(() => {
          observer.disconnect();
          resolve();
        }, 140);
      },
      { threshold: Array.from({ length: 21 }, (_, step) => step / 20) }
    );
    observer.observe(element);
  });
}
