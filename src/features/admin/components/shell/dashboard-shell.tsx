import type { ReactNode } from "react";

import { PageShell } from "@/components/shared/page-shell";
import { TooltipProvider } from "@/components/ui/tooltip";

import { DashboardNav } from "./dashboard-nav";

/**
 * Frame around every dashboard page: the section navigation, and a page that
 * is wider and starts higher than the public ones, since it holds tables
 * rather than prose.
 */
export function DashboardShell({ pathname, children }: { pathname: string; children: ReactNode }) {
  return (
    // Tables are full of tooltips; a short delay keeps them from flickering under a passing pointer.
    <TooltipProvider delay={300} closeDelay={100}>
      <PageShell className="max-w-6xl pt-20 sm:pt-24">
        <DashboardNav pathname={pathname} />
        {children}
      </PageShell>
    </TooltipProvider>
  );
}
