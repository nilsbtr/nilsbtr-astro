import { PageShell } from "@/components/shared/page-shell";
import { PageTitle } from "@/components/shared/page-title";
import { Toaster } from "@/components/ui/sonner";
import type { SessionUser } from "@/lib/auth/client";

import { useSessionUser } from "../hooks/use-session-user";
import { DataSection } from "./data-section";
import { DeleteAccountSection } from "./delete-account-section";
import { PasswordForm } from "./password-form";
import { ProfileForm } from "./profile-form";

/**
 * The signed-in user's account settings: who they are, how they sign in, and
 * control over their data.
 */
export function ProfileSettings({ initialUser }: { initialUser: SessionUser }) {
  const user = useSessionUser(initialUser);

  return (
    <PageShell className="max-w-xl">
      <header>
        <PageTitle className="text-4xl sm:text-5xl">Your profile</PageTitle>
        <p className="mt-4 max-w-lg text-pretty text-muted-foreground">
          Choose how you appear on the site, keep your sign-in details up to date and stay in
          control of your data.
        </p>
      </header>
      <div className="mt-8 grid gap-6">
        <ProfileForm user={user} />
        <PasswordForm user={user} />
        <DataSection />
        <DeleteAccountSection user={user} />
      </div>
      <Toaster />
    </PageShell>
  );
}
