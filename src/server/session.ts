import { auth } from "./auth";

/** The visitor's session, or null when they are signed out. */
export async function getSession(headers: Headers) {
  return auth.api.getSession({ headers });
}

export type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>;
