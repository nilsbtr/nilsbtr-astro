/** The two files in the editor and the tabs above them. */
export function createFiles(stage: HTMLElement) {
  const files = Array.from(stage.querySelectorAll<HTMLElement>("[data-file]"));
  const tabs = Array.from(stage.querySelectorAll<HTMLElement>("[data-tab]"));

  return {
    files,
    tabs,
    /** Makes one of them the current one, also for whoever has the page read to them. */
    select(current: number) {
      files.forEach((file, index) => {
        const isCurrent = index === current;
        if (isCurrent) file.removeAttribute("aria-hidden");
        else file.setAttribute("aria-hidden", "true");
        tabs[index].setAttribute("aria-pressed", String(isCurrent));
      });
    },
  };
}
