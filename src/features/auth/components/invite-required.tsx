import { AuthShell, AuthSwitchLink } from "./auth-shell";

/** Stands in for the sign-up form while the visitor has no invite. */
export function InviteRequired() {
  return (
    <AuthShell
      title="Invite only"
      description="Open the link you were sent and this page turns into the sign-up form. If the link no longer works, ask whoever sent it for a new one."
      footer={
        <>
          <AuthSwitchLink prompt="Already have an account?" href="/login">
            Sign in
          </AuthSwitchLink>
          <p className="mt-4 text-foreground">
            <a href="/" className="pill">
              Back to the start
            </a>
          </p>
        </>
      }
    />
  );
}
