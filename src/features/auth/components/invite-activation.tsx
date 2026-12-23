import { useEffect, useRef, useState } from "react";

import { Spinner } from "@/components/shared/spinner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";
import { HAS_ACCOUNT } from "@/lib/auth/error-codes";
import { useRouter } from "@/lib/router";

import { AuthShell } from "./auth-shell";

type Status = "activating" | "success" | "error";

const TITLES: Record<Status, string> = {
  activating: "Checking your invite",
  success: "You're in",
  error: "This invite didn't work",
};

/** Redeems an invite token on mount, then forwards the visitor to sign-up. */
export function InviteActivation({ token }: { token: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("activating");
  const [message, setMessage] = useState("");
  const [needsNewLink, setNeedsNewLink] = useState(true);
  const activated = useRef(false);

  useEffect(() => {
    if (activated.current) return;
    activated.current = true;

    async function activate() {
      const { error } = await authClient.invite.activate({ token });

      if (error) {
        setStatus("error");
        setMessage(error.message ?? "This invite is invalid or has expired.");
        setNeedsNewLink(error.code !== HAS_ACCOUNT);
        return;
      }

      setStatus("success");
      router.push("/signup");
    }

    activate();
  }, [token, router]);

  const descriptions: Record<Status, string> = {
    activating: "Please wait while we verify your invitation.",
    success: "Redirecting you to sign up…",
    error: message,
  };

  return (
    <AuthShell title={TITLES[status]} description={descriptions[status]}>
      <p role="status" className="sr-only">
        {TITLES[status]} {descriptions[status]}
      </p>
      {status === "error" && (
        <div className="grid gap-5">
          <p className="text-sm text-muted-foreground">
            {needsNewLink
              ? "The invite link may have expired or already been used. Please contact the person who invited you for a new link."
              : "The invite is still unused, so the link works for the person you meant it for."}
          </p>
          <Button
            variant="outline"
            size="lg"
            className="w-full"
            nativeButton={false}
            render={<a href="/" />}
          >
            Back to home
          </Button>
        </div>
      )}
      {status === "activating" && (
        <div className="flex justify-center py-2">
          <Spinner aria-hidden="true" className="size-6 text-muted-foreground" />
        </div>
      )}
    </AuthShell>
  );
}
