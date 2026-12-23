import type { BetterAuthPlugin, GenericEndpointContext } from "better-auth";
import {
  APIError,
  createAuthEndpoint,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";

import { HAS_ACCOUNT } from "@/lib/auth/error-codes";

import { db } from "./db";

/** Where the invite plugin keeps the token of an opened invite, signed, until the visitor signs up. */
const INVITE_COOKIE = "invite_token";

async function hasAnyUsers() {
  return Boolean(await db.query.user.findFirst({ columns: { id: true } }));
}

/**
 * Whether the request comes with an invite that still works. The invite plugin
 * looks at it only once the account exists, and then ignores a cookie with a
 * wrong signature, so this has to happen before.
 */
async function hasInvite(ctx: GenericEndpointContext) {
  const { name } = ctx.context.createAuthCookie(INVITE_COOKIE);
  const token = await ctx.getSignedCookie(name, ctx.context.secret);
  if (!token) return false;

  const invite = await db.query.invite.findFirst({
    where: (table, { and, eq, gt }) =>
      and(eq(table.token, token), eq(table.status, "pending"), gt(table.expiresAt, new Date())),
    with: { inviteUses: { columns: { id: true } } },
  });

  return Boolean(invite && (invite.infinityMaxUses || invite.inviteUses.length < invite.maxUses));
}

/** Whether whoever sent this request may create an account: with an invite, or as the first user. */
async function maySignUp(ctx: GenericEndpointContext) {
  return (await hasInvite(ctx)) || !(await hasAnyUsers());
}

/** The cookies of a request without the one an opened invite left behind. */
function withoutInvite(ctx: GenericEndpointContext) {
  const { name } = ctx.context.createAuthCookie(INVITE_COOKIE);
  const cookies = ctx.headers?.get("cookie")?.split(";") ?? [];
  return cookies.filter((cookie) => cookie.split("=")[0].trim() !== name).join(";");
}

/**
 * Closes the sign-up to everyone without an invite, and invites to everyone
 * with an account: the invite plugin would give them the role in the invite,
 * which turns an administrator who tries a link into a plain user.
 *
 * `auth.api.canSignUp` tells pages in advance.
 */
export const inviteOnly = () =>
  ({
    id: "invite-only",
    endpoints: {
      canSignUp: createAuthEndpoint.serverOnly({ method: "GET", requireHeaders: true }, maySignUp),
    },
    hooks: {
      before: [
        {
          matcher: ({ path }) => path === "/sign-up/email",
          handler: createAuthMiddleware(async (ctx) => {
            if (!(await maySignUp(ctx))) {
              throw new APIError("FORBIDDEN", {
                message: "An invitation is required to sign up.",
              });
            }
          }),
        },
        {
          matcher: ({ path }) => path === "/invite/activate" || path === "/invite/:token",
          handler: createAuthMiddleware(async (ctx) => {
            if (await getSessionFromCtx(ctx)) {
              throw new APIError("BAD_REQUEST", {
                code: HAS_ACCOUNT,
                message: "You already have an account. Invites are for new ones.",
              });
            }
          }),
        },
        {
          matcher: ({ path }) => path?.startsWith("/sign-in/") ?? false,
          handler: createAuthMiddleware(async (ctx) => ({
            context: { headers: new Headers({ cookie: withoutInvite(ctx) }) },
          })),
        },
      ],
    },
  }) satisfies BetterAuthPlugin;
