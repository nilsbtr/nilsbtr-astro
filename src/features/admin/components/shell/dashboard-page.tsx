import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

/*
 * Scaffolding of a dashboard page. Its blocks settle in with a short stagger
 * (`settle` in account.css), and the whole page is in place in about half a second.
 */

/** Body of a dashboard page. Its header and sections must be direct beats of it. */
export function DashboardPage({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn("settle mt-8 flex flex-col gap-6", className)}>{children}</div>;
}

/** Title of a dashboard page, with an optional description and the page's main actions. */
export function DashboardPageHeader({
  title,
  description,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** The page's main actions, shown beside the title. */
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-xl text-sm text-pretty text-muted-foreground">{description}</p>
        )}
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

/** One block of a dashboard page. */
export function DashboardSection(props: ComponentProps<"div">) {
  return <div {...props} />;
}
