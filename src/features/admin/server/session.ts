import { ADMIN_ROLE, hasRole } from "@/lib/auth/roles";
import { type Session, getSession } from "@/server/session";

declare const verified: unique symbol;

/**
 * Proof that a session was checked and belongs to an administrator. Every
 * query of the dashboard asks for one, and `toAdminSession` is the only place
 * that hands it out, so a page can't read anything it forgot to guard.
 */
export type AdminSession = Session & { readonly [verified]: true };

export function toAdminSession(session: Session | null): AdminSession | null {
  return session && hasRole(session.user.role, ADMIN_ROLE) ? (session as AdminSession) : null;
}

/** The session of a signed-in administrator, or null for anyone else. */
export async function getAdminSession(headers: Headers) {
  return toAdminSession(await getSession(headers));
}
