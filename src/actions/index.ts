import { z } from "astro/zod";
import { type ActionAPIContext, ActionError, defineAction } from "astro:actions";

import * as invites from "@/features/admin/server/mutations/invites";
import * as users from "@/features/admin/server/mutations/users";
import { getAdminSession } from "@/features/admin/server/session";
import { loadDashboardView } from "@/features/admin/server/view";

/**
 * Wraps a dashboard mutation. It gets the raw input: the mutation checks the
 * session first and then validates, and reports either as a result the form
 * can show.
 */
function mutation<Input, Result>(handler: (input: Input, headers: Headers) => Promise<Result>) {
  return defineAction({
    handler: (input: unknown, context: ActionAPIContext) =>
      handler(input as Input, context.request.headers),
  });
}

export const server = {
  admin: {
    /** The data of a dashboard page, for moving between pages without a reload. */
    view: defineAction({
      input: z.object({ path: z.string().max(2048) }),
      handler: async ({ path }, context) => {
        const admin = await getAdminSession(context.request.headers);
        if (!admin) throw new ActionError({ code: "UNAUTHORIZED" });

        return loadDashboardView(admin, new URL(path, context.url.origin));
      },
    }),
    createInvite: mutation(invites.createInvite),
    revokeInvite: mutation(invites.revokeInvite),
    clearExpiredInvites: mutation((_input: undefined, headers) =>
      invites.clearExpiredInvites(headers)
    ),
    setUserRole: mutation(users.setUserRole),
    banUser: mutation(users.banUser),
    unbanUser: mutation(users.unbanUser),
    removeUser: mutation(users.removeUser),
    updateUser: mutation(users.updateUser),
    setUserPassword: mutation(users.setUserPassword),
    revokeUserSession: mutation(users.revokeUserSession),
    revokeUserSessions: mutation(users.revokeUserSessions),
  },
};
