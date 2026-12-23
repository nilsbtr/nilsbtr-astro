import type { LegalLanguage, Operator } from "../types";
import { Missing, ProseLink } from "./blocks";

const LABELS = {
  de: { email: "E-Mail", phone: "Telefon", missing: "fehlt" },
  en: { email: "Email", phone: "Phone", missing: "missing" },
} as const;

/** Name and contact details of whoever runs the site. */
export function OperatorCard({ operator, lang }: { operator: Operator; lang: LegalLanguage }) {
  const labels = LABELS[lang];

  return (
    <address className="rounded-2xl bg-secondary/60 p-5 not-italic sm:p-6">
      <p className="text-lg font-semibold text-foreground">{operator.name}</p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5">
        <dt>{labels.email}</dt>
        <dd>
          {operator.email ? (
            <ProseLink href={`mailto:${operator.email}`}>{operator.email}</ProseLink>
          ) : (
            <Missing>LEGAL_EMAIL {labels.missing}</Missing>
          )}
        </dd>
        {operator.phone && (
          <>
            <dt>{labels.phone}</dt>
            <dd>
              <ProseLink href={`tel:${operator.phone.replace(/[^\d+]/g, "")}`}>
                {operator.phone}
              </ProseLink>
            </dd>
          </>
        )}
      </dl>
    </address>
  );
}
