export type NavItem = { href: string; label: string };

/** Primary navigation, in display order. The wordmark leads home. */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/projects", label: "Projects" },
  { href: "/stack", label: "Stack" },
  { href: "/social", label: "Social" },
];

/**
 * The clauses of the sentence on the homepage, in the order they are said. Each
 * one is also the address of its section there, such as `/#writing`. The last
 * one stays last: its scene puts the full stop and floods the page.
 */
export const CLAUSES = ["writing", "training", "listening", "fussing"] as const;
export type Clause = (typeof CLAUSES)[number];
