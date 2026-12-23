/** Date of the current version of the privacy policy. Update it with every change to the text. */
export const PRIVACY_POLICY_UPDATED = new Date("2026-10-13T12:00:00+02:00");

/** Service providers that process data on the site's behalf. */
export const PROCESSORS = {
  vercel: {
    name: "Vercel Inc.",
    address: "440 N Barranca Ave #4133, Covina, CA 91723, USA",
    privacyUrl: "https://vercel.com/legal/privacy-policy",
  },
  neon: {
    name: "Neon, LLC",
    privacyUrl: "https://neon.com/privacy-policy",
  },
} as const;

/** The supervisory authority in charge of this site, in Lower Saxony. */
export const SUPERVISORY_AUTHORITY = {
  name: "Der Landesbeauftragte für den Datenschutz Niedersachsen",
  address: "Prinzenstraße 5, 30159 Hannover",
  url: "https://www.lfd.niedersachsen.de",
} as const;

/** How long Neon keeps backups of the database, for restoring it. */
export const DATABASE_BACKUP_DAYS = 7;

/** The German data protection authorities, for finding the one in charge. */
export const SUPERVISORY_AUTHORITIES_URL =
  "https://www.bfdi.bund.de/DE/Service/Anschriften/Laender/Laender-node.html";
