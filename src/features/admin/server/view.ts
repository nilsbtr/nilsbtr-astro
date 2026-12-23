import {
  INVITE_LIST_DEFAULTS,
  USER_LIST_DEFAULTS,
  getListHref,
  getPageCount,
  parseInviteListQuery,
  parseUserListQuery,
} from "../lib/list-query";
import { DASHBOARD_ROUTES } from "../lib/routes";
import type { DashboardView } from "../types";
import { countExpiredInvites, listInvites, listOpenInvites } from "./invites";
import type { AdminSession } from "./session";
import { getDashboardStats } from "./stats";
import { getUser, listRecentUsers, listUsers } from "./users";

/** How many rows each of the overview's excerpts shows. */
const EXCERPT_LENGTH = 5;

/** Everything the dashboard page at an address shows. */
export async function loadDashboardView(admin: AdminSession, url: URL): Promise<DashboardView> {
  const pathname = url.pathname.replace(/\/+$/, "");
  const params = Object.fromEntries(url.searchParams);

  if (pathname === DASHBOARD_ROUTES.overview) {
    const [stats, recentUsers, openInvites] = await Promise.all([
      getDashboardStats(admin),
      listRecentUsers(admin, EXCERPT_LENGTH),
      listOpenInvites(admin, EXCERPT_LENGTH),
    ]);
    return { page: "overview", stats, recentUsers, openInvites };
  }

  if (pathname === DASHBOARD_ROUTES.users) {
    const query = parseUserListQuery(params);
    const { users, total } = await listUsers(admin, query);

    // A page past the end, e.g. after the last user on it was deleted, becomes the last one there is.
    const pageCount = getPageCount(total);
    if (query.page > pageCount) {
      const lastPage = { ...query, page: pageCount };
      return {
        page: "redirect",
        to: getListHref(DASHBOARD_ROUTES.users, lastPage, USER_LIST_DEFAULTS),
      };
    }
    return { page: "users", query, users, total, currentUserId: admin.user.id };
  }

  if (pathname === DASHBOARD_ROUTES.invites) {
    const query = parseInviteListQuery(params);
    const [{ invites, total }, expiredCount] = await Promise.all([
      listInvites(admin, query),
      countExpiredInvites(admin),
    ]);

    const pageCount = getPageCount(total);
    if (query.page > pageCount) {
      const lastPage = { ...query, page: pageCount };
      return {
        page: "redirect",
        to: getListHref(DASHBOARD_ROUTES.invites, lastPage, INVITE_LIST_DEFAULTS),
      };
    }
    return { page: "invites", query, invites, total, expiredCount };
  }

  const userId = pathname.startsWith(`${DASHBOARD_ROUTES.users}/`)
    ? decodeURIComponent(pathname.slice(DASHBOARD_ROUTES.users.length + 1))
    : null;
  const user = userId && !userId.includes("/") ? await getUser(admin, userId) : null;

  return user
    ? { page: "user", user, isSelf: user.id === admin.user.id }
    : { page: "not-found", subject: userId ? "user" : "page" };
}
