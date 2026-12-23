export const USER_ROLE = "user" as const;
export const ADMIN_ROLE = "admin" as const;

export type Role = typeof USER_ROLE | typeof ADMIN_ROLE;

/** Whether a (possibly comma-separated) role string includes the given role. */
export function hasRole(roleNames: string | null | undefined, role: Role) {
  return roleNames?.split(",").some((name) => name.trim() === role) ?? false;
}
