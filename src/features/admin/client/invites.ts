import { actions } from "astro:actions";

import type { CreateInviteInput, InviteIdInput } from "../schemas";

/* The invite mutations as the browser calls them. The logic lives in server/mutations. */

export const createInvite = (input: CreateInviteInput) => actions.admin.createInvite.orThrow(input);
export const revokeInvite = (input: InviteIdInput) => actions.admin.revokeInvite.orThrow(input);
export const clearExpiredInvites = () => actions.admin.clearExpiredInvites.orThrow(undefined);
