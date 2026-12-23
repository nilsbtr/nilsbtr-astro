import { CONSENT_EVENT, type ConsentChoice, getConsent, setConsent } from "@/lib/consent";

/** Shows the visitor's analytics choice in the text, and lets them change it there. */
export function initConsentStatus() {
  for (const status of document.querySelectorAll("[data-consent-status]")) {
    const parts = status.querySelectorAll<HTMLElement>("[data-when]");

    const sync = () => {
      const choice = getConsent() ?? "none";
      for (const part of parts) part.hidden = !part.dataset.when!.split(" ").includes(choice);
    };

    for (const button of status.querySelectorAll<HTMLElement>("[data-consent-set]")) {
      button.addEventListener("click", () => {
        setConsent(button.dataset.consentSet as ConsentChoice);
        // The button just pressed is gone now; keep the keyboard where it was.
        status.querySelector<HTMLElement>("button:not([hidden])")?.focus();
      });
    }

    document.addEventListener(CONSENT_EVENT, sync);
    window.addEventListener("storage", sync);
    sync();
  }
}
