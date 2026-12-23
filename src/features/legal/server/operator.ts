import { LEGAL_EMAIL, LEGAL_NAME, LEGAL_PHONE } from "astro:env/server";

import { siteConfig } from "@/config/site";

import type { Operator } from "../types";

/**
 * The details come from the environment so they stay out of the repository.
 * They are read when the privacy policy is rendered, which for this static
 * page is at build time.
 */
export function getOperator(): Operator {
  return {
    name: LEGAL_NAME?.trim() || siteConfig.name,
    email: LEGAL_EMAIL?.trim() || null,
    phone: LEGAL_PHONE?.trim() || null,
  };
}
