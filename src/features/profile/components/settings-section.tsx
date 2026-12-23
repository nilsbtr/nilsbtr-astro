import { type ReactNode, useId } from "react";

import { Surface } from "@/components/shared/surface";

/** One group of settings on the profile page: a titled panel holding a form. */
export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId}>
      <Surface className="p-6">
        <h2
          id={headingId}
          className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
        >
          {title}
        </h2>
        <p className="mt-1.5 max-w-xl text-sm text-pretty text-muted-foreground">{description}</p>
        <div className="mt-6">{children}</div>
      </Surface>
    </section>
  );
}
