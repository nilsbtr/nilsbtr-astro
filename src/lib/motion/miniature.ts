/**
 * The homepage also runs in a small window on the projects page. This is all
 * the two know of each other, besides the addresses of the clauses.
 */
type Miniature = {
  /** The lines the dot draws, as path data in pixels of the page. */
  readonly lines: readonly string[];
  /** Where the dot is in its window, or null once it has become the page. */
  readonly dot: { x: number; y: number } | null;
};

declare global {
  interface Window {
    /** Where the homepage puts it as soon as its lines are laid. Never there without motion. */
    miniature?: Miniature;
  }
}

/** The homepage says so on its window whenever it has laid its lines, also after a resize. */
export const LINES_EVENT = "lineslaid";

/** Longer than this is a sign that something in there went wrong, in milliseconds. */
const PATIENCE = 5000;

/** Resolves once the homepage in the small window has laid its lines. */
export function whenLaid(view: Window) {
  if (view.miniature) return Promise.resolve();
  return new Promise<void>((resolve) => {
    view.addEventListener(LINES_EVENT, () => resolve(), { once: true });
    window.setTimeout(resolve, PATIENCE);
  });
}

/**
 * Tells the homepage that it is in the small window, and what can reach into it.
 * It leaves out by itself what makes no sense there, see `data-miniature`.
 */
export function markAsMiniature(page: Document, reachedBy: "mouse" | "nothing") {
  page.documentElement.dataset.miniature = reachedBy;
}
