import { wantsMotion } from "@/lib/motion/preference";
import { type Theme, applyTheme, getTheme } from "@/lib/theme";

function describe(button: HTMLElement, theme: Theme) {
  button.setAttribute(
    "aria-label",
    theme === "dark" ? "Switch to the light theme" : "Switch to the dark theme"
  );
}

function syncBrowserChrome(theme: Theme) {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = meta.dataset[theme] ?? meta.content;
}

/** Switches the theme; the new one grows as a circle out of the button. */
export function initThemeToggle() {
  const button = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
  if (!button) return;

  describe(button, getTheme());
  syncBrowserChrome(getTheme());

  button.addEventListener("click", async () => {
    const next: Theme = getTheme() === "dark" ? "light" : "dark";
    const update = () => {
      applyTheme(next);
      describe(button, next);
      syncBrowserChrome(next);
    };

    const canAnimate = "startViewTransition" in document && wantsMotion();
    if (!canAnimate) return update();

    const root = document.documentElement;
    const { left, top, width, height } = button.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    root.dataset.themeSwitching = "";
    const transition = document.startViewTransition(update);
    try {
      await transition.ready;
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        {
          duration: 650,
          easing: "cubic-bezier(0.65, 0, 0.35, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );
      await transition.finished;
    } catch {
      // Skipped, e.g. by a second click. The theme has changed either way.
    } finally {
      delete root.dataset.themeSwitching;
    }
  });
}
