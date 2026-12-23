import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** The container of account screens: an outlined panel without a resting shadow. */
export function Surface({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("rounded-2xl border border-border bg-card/60", className)} {...props} />
  );
}
