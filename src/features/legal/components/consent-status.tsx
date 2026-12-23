import type { LegalLanguage } from "../types";

const LABELS = {
  de: {
    heading: "Ihre Entscheidung",
    granted: "Eingewilligt",
    denied: "Abgelehnt",
    none: "Noch nicht entschieden",
    grant: "Einwilligen",
    withdraw: "Einwilligung widerrufen",
    deny: "Ablehnen",
  },
  en: {
    heading: "Your choice",
    granted: "Allowed",
    denied: "Declined",
    none: "Not decided yet",
    grant: "Allow",
    withdraw: "Withdraw consent",
    deny: "Decline",
  },
} as const;

/**
 * The visitor's current analytics choice, with the controls to change it right
 * where the processing is explained. Withdrawing takes one click, just as
 * agreeing did. The page's script (legal.ts) reads the choice from the browser
 * and shows the parts that apply to it, named in `data-when`.
 */
export function ConsentStatus({ lang }: { lang: LegalLanguage }) {
  const labels = LABELS[lang];

  return (
    <div
      data-consent-status
      className="flex min-h-20 flex-col gap-4 rounded-2xl border border-border p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <p>
        {labels.heading}
        <span role="status" className="block font-semibold text-foreground">
          <span data-when="granted" hidden>
            {labels.granted}
          </span>
          <span data-when="denied" hidden>
            {labels.denied}
          </span>
          <span data-when="none">{labels.none}</span>
        </span>
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="pill" data-when="granted" data-consent-set="denied" hidden>
          {labels.withdraw}
        </button>
        <button type="button" className="pill" data-when="none" data-consent-set="denied">
          {labels.deny}
        </button>
        <button type="button" className="pill" data-when="none denied" data-consent-set="granted">
          {labels.grant}
        </button>
      </div>
    </div>
  );
}
