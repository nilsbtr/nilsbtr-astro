import { defineMiddleware } from "astro:middleware";

const PROTECTED = /^\/(dashboard|profile)(\/|$)/;

/**
 * Sends signed-out visitors of the account pages to the login screen, and
 * keeps everything rendered on demand out of shared caches. The pages and
 * actions check the session and the role again themselves.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next();

  const { pathname } = context.url;
  if (PROTECTED.test(pathname)) {
    const { getSession } = await import("@/server/session");
    const session = await getSession(context.request.headers);
    if (!session) {
      return context.redirect(`/login?callbackURL=${encodeURIComponent(pathname)}`);
    }
    context.locals.session = session;
  }

  const response = await next();
  if (!response.headers.has("cache-control")) {
    response.headers.set("Cache-Control", "private, no-store");
  }
  return response;
});
