import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements, userAc } from "better-auth/plugins/admin/access";

import { ADMIN_ROLE, type Role, USER_ROLE } from "@/lib/auth/roles";

/** What there is to be allowed, on top of what the auth library already knows. */
const statement = {
  ...defaultStatements,
  invite: ["create"],
} as const;

export const ac = createAccessControl(statement);

/** What each role may do. */
export const roles = {
  [USER_ROLE]: ac.newRole({ ...userAc.statements, invite: [] }),
  [ADMIN_ROLE]: ac.newRole({ ...adminAc.statements, invite: ["create"] }),
} satisfies Record<Role, unknown>;

type PermissionMap = {
  [K in keyof typeof statement]?: (typeof statement)[K][number][];
};

export function hasPermission(roleNames: string | null | undefined, permissions: PermissionMap) {
  if (!roleNames) return false;

  return roleNames.split(",").some((name) => {
    const role = roles[name.trim() as Role] as (typeof roles)[Role] | undefined;
    return role?.authorize(permissions).success ?? false;
  });
}
