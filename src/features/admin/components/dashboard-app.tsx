import { type ReactNode, startTransition, useEffect, useState } from "react";

import { actions } from "astro:actions";

import { UserRemove01Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import { Surface } from "@/components/shared/surface";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { siteConfig } from "@/config/site";
import { Link, navigate, registerRoutes } from "@/lib/router";

import { INVITE_LIST_DEFAULTS, USER_LIST_DEFAULTS } from "../lib/list-query";
import { DASHBOARD_ROUTES } from "../lib/routes";
import type { DashboardView } from "../types";
import { EmptyState } from "./empty-state";
import { CreateInviteButton } from "./invites/create-invite-dialog";
import { InvitesTable } from "./invites/invites-table";
import { InvitesToolbar } from "./invites/invites-toolbar";
import { ListQueryProvider, ListResults } from "./list/list-query";
import { OpenInvitesPanel } from "./overview/open-invites-panel";
import { RecentUsersPanel } from "./overview/recent-users-panel";
import { StatTiles } from "./overview/stat-tiles";
import { DashboardPage, DashboardPageHeader, DashboardSection } from "./shell/dashboard-page";
import { DashboardShell } from "./shell/dashboard-shell";
import { UserDetails } from "./users/user-details";
import { UsersTable } from "./users/users-table";
import { UsersToolbar } from "./users/users-toolbar";

/** What a view is called. */
export function getViewName(view: DashboardView) {
  const titles = {
    overview: "Dashboard",
    users: "Users",
    invites: "Invites",
    user: view.page === "user" ? view.user.name : "User",
    "not-found": "Not found",
    redirect: "Dashboard",
  };
  return titles[view.page];
}

function ViewContent({ view }: { view: DashboardView }): ReactNode {
  switch (view.page) {
    case "overview":
      return (
        <DashboardPage>
          <DashboardPageHeader
            title="Overview"
            description="Who has an account, who is signed in, and who can still sign up."
          >
            <CreateInviteButton />
          </DashboardPageHeader>
          <DashboardSection>
            <StatTiles stats={view.stats} />
          </DashboardSection>
          <DashboardSection className="grid items-start gap-6 lg:grid-cols-2">
            <RecentUsersPanel users={view.recentUsers} />
            <OpenInvitesPanel invites={view.openInvites} />
          </DashboardSection>
        </DashboardPage>
      );

    case "users":
      return (
        <DashboardPage>
          <DashboardPageHeader
            title="Users"
            description="Everyone with an account. Open a user to edit their details, or use the menu at the end of their row."
          >
            <CreateInviteButton />
          </DashboardPageHeader>
          <DashboardSection className="flex flex-col gap-3">
            <ListQueryProvider query={view.query} defaults={USER_LIST_DEFAULTS}>
              <UsersToolbar />
              <ListResults>
                <UsersTable
                  users={view.users}
                  total={view.total}
                  currentUserId={view.currentUserId}
                />
              </ListResults>
            </ListQueryProvider>
          </DashboardSection>
        </DashboardPage>
      );

    case "invites":
      return (
        <DashboardPage>
          <DashboardPageHeader
            title="Invites"
            description="Sign-up is invite-only. Each invite is a link that lets its holder create an account until it is used up or expires."
          >
            <CreateInviteButton />
          </DashboardPageHeader>
          <DashboardSection className="flex flex-col gap-3">
            <ListQueryProvider query={view.query} defaults={INVITE_LIST_DEFAULTS}>
              <InvitesToolbar expiredCount={view.expiredCount} />
              <ListResults>
                <InvitesTable invites={view.invites} total={view.total} state={view.query.state} />
              </ListResults>
            </ListQueryProvider>
          </DashboardSection>
        </DashboardPage>
      );

    case "user":
      return <UserDetails key={view.user.id} user={view.user} isSelf={view.isSelf} />;

    default:
      return (
        <DashboardPage>
          <DashboardSection>
            <Surface>
              <EmptyState
                icon={UserRemove01Icon}
                title={
                  view.page === "not-found" && view.subject === "user"
                    ? "User not found"
                    : "Page not found"
                }
                description="There is nothing at this address. The account may have been deleted."
              >
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href={DASHBOARD_ROUTES.users} />}
                >
                  Back to users
                </Button>
              </EmptyState>
            </Surface>
          </DashboardSection>
        </DashboardPage>
      );
  }
}

/**
 * The dashboard. The server renders the first page; from then on it moves
 * between pages by asking for their data, so an open dialog or a toast
 * survives both navigating and refreshing.
 *
 * All views come with it. Loading them one by one would save an administrator
 * 13 of 256 KB, and cost them a wait at the first visit of each.
 */
export function DashboardApp({
  initialView,
  pathname,
}: {
  initialView: DashboardView;
  pathname: string;
}) {
  const [view, setView] = useState(initialView);

  useEffect(() => {
    let latest = 0;

    return registerRoutes({
      owns: (url) =>
        url.origin === window.location.origin && /^\/dashboard(\/|$)/.test(url.pathname),
      load: async (url) => {
        const request = ++latest;
        const { data, error } = await actions.admin.view({ path: url.pathname + url.search });
        // A newer navigation has started since; its answer is the one to show.
        if (request !== latest) return;

        if (error) {
          // Signed out or demoted in the meantime: let the server decide where to go.
          if (error.code === "UNAUTHORIZED") window.location.reload();
          else toast.error("Couldn't load this page. Check your connection and try again.");
          return;
        }
        if (data.page === "redirect") return navigate(data.to, { replace: true });

        startTransition(() => setView(data));
      },
    });
  }, []);

  useEffect(() => {
    document.title = `${getViewName(view)} | ${siteConfig.name}`;
  }, [view]);

  return (
    <>
      <DashboardShell pathname={pathname}>
        <ViewContent key={view.page} view={view} />
      </DashboardShell>
      <Toaster />
    </>
  );
}
