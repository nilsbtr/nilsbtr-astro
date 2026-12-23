import { actions } from "astro:actions";

import type {
  BanUserInput,
  RevokeUserSessionInput,
  SetUserPasswordInput,
  SetUserRoleInput,
  UpdateUserInput,
  UserIdInput,
} from "../schemas";

/* The user mutations as the browser calls them. The logic lives in server/mutations. */

export const setUserRole = (input: SetUserRoleInput) => actions.admin.setUserRole.orThrow(input);
export const banUser = (input: BanUserInput) => actions.admin.banUser.orThrow(input);
export const unbanUser = (input: UserIdInput) => actions.admin.unbanUser.orThrow(input);
export const removeUser = (input: UserIdInput) => actions.admin.removeUser.orThrow(input);
export const updateUser = (input: UpdateUserInput) => actions.admin.updateUser.orThrow(input);
export const setUserPassword = (input: SetUserPasswordInput) =>
  actions.admin.setUserPassword.orThrow(input);
export const revokeUserSession = (input: RevokeUserSessionInput) =>
  actions.admin.revokeUserSession.orThrow(input);
export const revokeUserSessions = (input: UserIdInput) =>
  actions.admin.revokeUserSessions.orThrow(input);
