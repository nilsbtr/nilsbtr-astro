/** Stands in for the origin of the site, wherever it runs. */
const ORIGIN = "https://site.invalid";

/**
 * Resolves the post-login destination from an untrusted query value. Only
 * same-origin paths are accepted, so the login page can't be used as an open
 * redirect. The parser decides what is one, as browsers also read "/\\evil.com"
 * as an address of its own.
 */
export function getSafeCallbackUrl(raw: string | null, fallback = "/") {
  if (!raw?.startsWith("/") || !URL.canParse(raw, ORIGIN)) return fallback;
  return new URL(raw, ORIGIN).origin === ORIGIN ? raw : fallback;
}
