import type { ComponentProps } from "react";

import { Link } from "@/lib/router";
import { cn } from "@/lib/utils";

/** A link in running text, the same as on the public pages. */
export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return <Link className={cn("link rounded-sm text-foreground", className)} {...props} />;
}
