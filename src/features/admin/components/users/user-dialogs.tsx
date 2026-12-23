import { useState } from "react";

import { ADMIN_ROLE, USER_ROLE } from "@/lib/auth/roles";

import type { UserSummary } from "../../types";
import { BanUserDialog } from "./ban-user-dialog";
import { ChangeRoleDialog } from "./change-role-dialog";
import { RemoveUserDialog } from "./remove-user-dialog";

export type UserDialog = "promote" | "demote" | "ban" | "remove";

/**
 * The dialogs that ask before something is done to a user. Only the one that
 * was opened last is there, so a long list doesn't carry four for every row,
 * and it can still fade out.
 */
export function UserDialogs({
  user,
  current,
  onClose,
}: {
  user: UserSummary;
  current: UserDialog | null;
  onClose: () => void;
}) {
  const [last, setLast] = useState(current);
  if (current && current !== last) setLast(current);

  const dialog = {
    user,
    open: current !== null,
    onOpenChange(open: boolean) {
      if (!open) onClose();
    },
  };

  switch (last) {
    case "promote":
      return <ChangeRoleDialog key="promote" role={ADMIN_ROLE} {...dialog} />;
    case "demote":
      return <ChangeRoleDialog key="demote" role={USER_ROLE} {...dialog} />;
    case "ban":
      return <BanUserDialog {...dialog} />;
    case "remove":
      return <RemoveUserDialog {...dialog} />;
    default:
      return null;
  }
}
