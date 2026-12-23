import { PUBLIC_SITE_URL } from "astro:env/client";

const LOCALHOST_URL = "http://localhost:4321";

/** Absolute origin of the site, without a trailing slash. Safe on server and client. */
export function getBaseUrl() {
  if (typeof window !== "undefined") return window.location.origin;

  if (PUBLIC_SITE_URL) return PUBLIC_SITE_URL.trim().replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;

  return LOCALHOST_URL;
}
