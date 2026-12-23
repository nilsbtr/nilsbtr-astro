import { wake } from "./wake";

/** Without motion the projects wake up as they come into view. */
export function startStatic(root: HTMLElement) {
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (isIntersecting) wake(target.closest<HTMLElement>("[data-project]") ?? root);
    }
  });
  for (const exhibit of root.querySelectorAll("[data-exhibit]")) observer.observe(exhibit);
}
