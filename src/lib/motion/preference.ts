/** Whether the page may move. Decided in the head of the document, before anything is drawn. */
export const wantsMotion = () => document.documentElement.classList.contains("motion");

/**
 * Starts a page that moves, or its still version for whoever asked for less
 * motion. Both are loaded from here, so nobody downloads the one they don't get.
 */
export async function startPage(page: {
  /** The class on the document that says it moves. `moving` adds it once it is ready. */
  state: string;
  moving: () => Promise<void>;
  still: () => Promise<void>;
}) {
  if (!wantsMotion()) return page.still();
  try {
    await page.moving();
  } catch (error) {
    // Half of it would be worse than none: long empty tracks, exhibits that never wake up.
    console.error(error);
    document.documentElement.classList.remove("motion", page.state);
    await page.still();
  }
}
