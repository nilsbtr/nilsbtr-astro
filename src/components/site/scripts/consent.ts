import {
  CONSENT_EVENT,
  type ConsentChoice,
  getConsent,
  hasAnalyticsConsent,
  setConsent,
} from "@/lib/consent";

let started = false;

/** Loads Vercel's scripts, which are not on the page before the visitor agrees. */
async function startAnalytics() {
  // The projects page shows the homepage in a frame, which is not a visit of its own.
  if (started || !import.meta.env.PROD || window.top !== window) return;
  started = true;

  const [{ inject }, { injectSpeedInsights }] = await Promise.all([
    import("@vercel/analytics"),
    import("@vercel/speed-insights"),
  ]);
  // Checked again for every event, in case consent is withdrawn later.
  inject({ beforeSend: (event) => (hasAnalyticsConsent() ? event : null) });
  injectSpeedInsights({ beforeSend: (event) => (hasAnalyticsConsent() ? event : null) });
}

export function initConsent() {
  const root = document.documentElement;
  const sync = () => {
    const choice = getConsent();
    root.classList.toggle("consent-answered", choice !== null);
    if (choice === "granted") void startAnalytics();
  };

  document.addEventListener(CONSENT_EVENT, sync);
  // Keeps other open tabs in step.
  window.addEventListener("storage", sync);
  sync();

  // Pages without a footer, such as the dashboard, have neither of these.
  const prompt = document.querySelector<HTMLElement>("[data-consent]");
  const opener = document.querySelector<HTMLElement>("[data-consent-open]");
  if (!prompt || !opener) return;

  for (const button of prompt.querySelectorAll<HTMLElement>("[data-consent-answer]")) {
    button.addEventListener("click", () => {
      setConsent(button.dataset.consentAnswer as ConsentChoice);
      // The question is gone now; stay where it can be brought back.
      opener.focus({ preventScroll: true });
    });
  }

  opener.addEventListener("click", () => {
    root.classList.remove("consent-answered");
    prompt.querySelector<HTMLElement>("button")?.focus();
  });
}
