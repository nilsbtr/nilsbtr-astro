/**
 * The visitor's answer to the analytics prompt. Analytics read details of the
 * visitor's device, which German law (§ 25 TDDDG) and the GDPR only allow with
 * consent, so nothing is measured until this says "granted".
 *
 * The answer is kept in the browser's local storage, which is itself exempt
 * from consent: it only remembers a choice the visitor made.
 */
export type ConsentChoice = "granted" | "denied";

const STORAGE_KEY = "analytics-consent";

/**
 * Raise when what the prompt asks for changes, e.g. a new analytics provider.
 * Answers given to an older version are discarded and the visitor is asked again.
 */
const CONSENT_VERSION = 1;

/** Consent is asked for again after a year, as German regulators recommend. */
const MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

type StoredConsent = { choice: ConsentChoice; version: number; decidedAt: number };

/** Fired on the document when the answer changes. */
export const CONSENT_EVENT = "consentchange";

/** Holds the answer when local storage can't. */
let memoryFallback: ConsentChoice | null = null;

function isStoredConsent(value: unknown): value is StoredConsent {
  if (typeof value !== "object" || value === null) return false;
  const { choice, version, decidedAt } = value as Record<string, unknown>;
  return (
    (choice === "granted" || choice === "denied") &&
    version === CONSENT_VERSION &&
    typeof decidedAt === "number" &&
    Date.now() - decidedAt < MAX_AGE_MS
  );
}

function readConsent(): ConsentChoice | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const stored: unknown = JSON.parse(raw);
    return isStoredConsent(stored) ? stored.choice : null;
  } catch {
    return null;
  }
}

/** Records an answer, or clears it with null so the prompt is shown again. */
export function setConsent(choice: ConsentChoice | null) {
  try {
    if (choice) {
      const stored: StoredConsent = { choice, version: CONSENT_VERSION, decidedAt: Date.now() };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage can be unavailable, e.g. in private windows. The answer then
    // lasts for this page only, and analytics stay off once it is gone.
    memoryFallback = choice;
  }
  document.dispatchEvent(new CustomEvent(CONSENT_EVENT));
}

/** The current answer, including one that could not be stored. Null while the visitor hasn't given one. */
export function getConsent() {
  return readConsent() ?? memoryFallback;
}

/** Whether analytics may run right now. Checked again before every event is sent. */
export function hasAnalyticsConsent() {
  return getConsent() === "granted";
}
