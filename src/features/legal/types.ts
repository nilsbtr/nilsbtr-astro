import type { ReactNode } from "react";

/**
 * Who runs the site, as the privacy policy has to name the controller and how
 * to reach them (Art. 13 GDPR).
 */
export type Operator = {
  name: string;
  email: string | null;
  phone: string | null;
};

export type LegalLanguage = "de" | "en";

/** One numbered section of a legal page. */
export type LegalSection = {
  /** Anchor of the section, so it can be linked to directly. */
  id: string;
  title: string;
  content: ReactNode;
};

export type LegalText = {
  lang: LegalLanguage;
  title: string;
  description: string;
  updated: Date;
  /** The same page in the other language. */
  alternate: { lang: LegalLanguage; href: string; label: string };
  sections: LegalSection[];
};
