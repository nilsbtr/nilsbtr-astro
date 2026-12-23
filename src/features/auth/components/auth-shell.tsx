import type { ReactNode } from "react";

import { PageTitle } from "@/components/shared/page-title";
import { SubmitButton, type SubmitButtonProps } from "@/components/shared/submit-button";
import { TextLink } from "@/components/shared/text-link";

/**
 * Shared frame of every auth screen: the title as large as on the public pages,
 * with the form beside it, or below it where there is less room.
 */
export function AuthShell({
  title,
  description,
  footer,
  children,
}: {
  title: string;
  description: ReactNode;
  /** Shown below the title, e.g. a link to the other auth screen. */
  footer?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
      <header>
        <PageTitle className="text-(length:--title-size)">{title}</PageTitle>
        <div className="mt-5 grid max-w-[38rem] gap-4 text-[1.0625rem] leading-[1.55] text-pretty text-muted-foreground sm:mt-7 sm:text-[1.1875rem]">
          <p>{description}</p>
          {footer}
        </div>
      </header>
      {/* Forms here are filled in rarely and often on phones, so their controls are large. */}
      <div className="lg:pt-4 [&_[data-slot=field-label]]:text-base [&_[data-slot=input]]:h-12 [&_[data-slot=input]]:rounded-xl [&_[data-slot=input]]:border-foreground/40 [&_[data-slot=input]]:bg-card [&_[data-slot=input]]:px-3.5 [&_[data-slot=input]]:md:text-base">
        {children}
      </div>
    </div>
  );
}

/** The full-width submit button that closes an auth form. */
export function AuthSubmitButton(props: SubmitButtonProps) {
  return <SubmitButton size="lg" className="mt-2 h-12 w-full rounded-full text-base" {...props} />;
}

/** Line pointing to the other auth screen, e.g. "Already have an account? Sign in". */
export function AuthSwitchLink({
  prompt,
  href,
  children,
}: {
  prompt: string;
  href: string;
  children: ReactNode;
}) {
  return (
    <p className="text-muted-foreground">
      {prompt} <TextLink href={href}>{children}</TextLink>
    </p>
  );
}
