import { useEffect } from "react";

import { type SessionUser, authClient } from "@/lib/auth/client";
import { useRouter } from "@/lib/router";

/**
 * The signed-in user, starting with the one the server rendered the page for.
 * If the session ends while the page is open, the visitor is sent to the login
 * page, which brings them back afterwards.
 */
export function useSessionUser(initialUser: SessionUser): SessionUser {
  const router = useRouter();
  const { data: session, isPending, error } = authClient.useSession();
  const isSignedOut = !isPending && !session && !error;

  useEffect(() => {
    if (isSignedOut) {
      router.replace(`/login?callbackURL=${encodeURIComponent(window.location.pathname)}`);
    }
  }, [isSignedOut, router]);

  return session?.user ?? initialUser;
}
