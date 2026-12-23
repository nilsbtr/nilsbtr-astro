import { LINES_EVENT, markAsMiniature, whenLaid } from "@/lib/motion/miniature";
import { wantsMotion } from "@/lib/motion/preference";

/** The homepage in the small window. */
export type Page = {
  readonly window: Window;
  readonly document: Document;
  readonly height: number;
  /** How far it has been scrolled, and how far it can be. */
  readonly scrolled: number;
  readonly reach: number;
  scrollTo: (top: number) => void;
};

/** Loads the homepage into the frame. A mouse may be let in, see below; a finger has the map. */
export function openPage(frame: HTMLIFrameElement, reachedBy: "mouse" | "nothing") {
  return new Promise<Page>((resolve) => {
    frame.addEventListener("load", () => {
      const { contentWindow: view, contentDocument: page } = frame;
      if (!view || !page) return;
      markAsMiniature(page, reachedBy);
      resolve({
        window: view,
        document: page,
        get height() {
          return page.documentElement.scrollHeight;
        },
        get scrolled() {
          return view.scrollY;
        },
        get reach() {
          return page.documentElement.scrollHeight - view.innerHeight;
        },
        scrollTo: (top) => view.scrollTo({ top, behavior: "instant" }),
      });
    });
    frame.src = "/";
  });
}

/** Calls back once the page is laid out, and whenever it had to do that again. */
export async function onLayout({ window: view, document: page }: Page, react: () => void) {
  if (wantsMotion()) await whenLaid(view);
  react();
  view.addEventListener(LINES_EVENT, react);
  new ResizeObserver(react).observe(page.documentElement);
}

/** Keeps the theme in there the same as out here. */
export function followTheme({ document: page }: Page) {
  const outer = document.documentElement;
  const root = page.documentElement;
  const sync = () => {
    root.classList.toggle("dark", outer.classList.contains("dark"));
    root.style.colorScheme = outer.style.colorScheme;
  };
  sync();
  new MutationObserver(sync).observe(outer, { attributeFilter: ["class"] });
}

/**
 * A mouse can pluck the strings and press the buttons in there. Its wheel
 * still belongs to the page around it, and links open in the whole window.
 */
export function letIn(
  { window: view, document: page }: Page,
  { stage, frame, onUse }: { stage: HTMLElement; frame: HTMLIFrameElement; onUse: () => void }
) {
  // The keyboard has the stops beside it, and does not have to go through a second page.
  stage.addEventListener("pointerenter", ({ pointerType }) => {
    if (pointerType === "mouse") frame.inert = false;
  });
  stage.addEventListener("pointerleave", () => (frame.inert = true));
  if (stage.matches(":hover")) frame.inert = false;
  view.addEventListener("pointerdown", onUse);
  view.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      const unit = [1, 16, window.innerHeight][event.deltaMode];
      window.scrollBy({ top: event.deltaY * unit, behavior: "instant" });
    },
    { passive: false }
  );
  page.addEventListener("click", (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
    const isElsewhere = link && !link.getAttribute("href")?.startsWith("#");
    if (!isElsewhere || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    window.location.assign(link.href);
  });
}
