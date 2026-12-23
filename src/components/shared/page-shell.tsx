import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Outer frame of the settings and the dashboard: gutter, and the offset that clears the header. */
export function PageShell({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full px-6 pt-24 pb-24 sm:pt-32", className)} {...props} />;
}
