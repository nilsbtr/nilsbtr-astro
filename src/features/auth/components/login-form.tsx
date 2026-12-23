import { type SyntheticEvent, useState } from "react";

import { FormError } from "@/components/shared/form-error";
import { InputField } from "@/components/shared/input-field";
import { PasswordField } from "@/components/shared/password-field";
import { authClient } from "@/lib/auth/client";
import { useRouter } from "@/lib/router";

import { useRedirectAuthenticated } from "../hooks/use-redirect-authenticated";
import { getSafeCallbackUrl } from "../lib/callback-url";
import { AuthShell, AuthSubmitButton } from "./auth-shell";

const MISSING = {
  /** An email address or a username. */
  identifier: "Enter your email or username.",
  password: "Password is required.",
};

/**
 * All it has to check is that both fields are filled in, so it does without the
 * libraries behind the other forms. That is most of what this page would load.
 */
export function LoginForm() {
  const router = useRouter();
  // Known once the page runs in the browser; the server renders the form without it.
  const [callbackURL] = useState(() =>
    typeof window === "undefined"
      ? "/"
      : getSafeCallbackUrl(new URLSearchParams(window.location.search).get("callbackURL"))
  );

  const isRedirecting = useRedirectAuthenticated(callbackURL);
  const [serverError, setServerError] = useState<string | null>(null);

  const [errors, setErrors] = useState<Partial<Record<keyof typeof MISSING, string>>>({});
  const [isPending, setIsPending] = useState(false);

  if (isRedirecting) {
    return null;
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const identifier = String(values.get("identifier")).trim();
    const password = String(values.get("password"));

    setServerError(null);
    setErrors({
      identifier: identifier ? undefined : MISSING.identifier,
      password: password ? undefined : MISSING.password,
    });
    if (!identifier || !password) {
      const first = form.elements.namedItem(identifier ? "password" : "identifier");
      if (first instanceof HTMLElement) first.focus();
      return;
    }

    setIsPending(true);
    // Usernames never contain an "@", so it tells the two apart.
    const { error } = identifier.includes("@")
      ? await authClient.signIn.email({ email: identifier, password })
      : await authClient.signIn.username({ username: identifier.toLowerCase(), password });

    if (error) {
      setServerError(error.message ?? "Failed to sign in.");
      setIsPending(false);
      return;
    }

    router.push(callbackURL);
  }

  return (
    <AuthShell
      title="Sign in"
      description="Welcome back."
      footer={
        <p className="text-muted-foreground">
          New here? Accounts are by invitation, so start with the link you were sent.
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="grid gap-4">
        {serverError && <FormError>{serverError}</FormError>}
        <InputField
          id="identifier"
          name="identifier"
          label="Email or username"
          type="text"
          placeholder="you@example.com"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          error={errors.identifier ? { message: errors.identifier } : undefined}
        />
        <PasswordField
          id="password"
          name="password"
          label="Password"
          autoComplete="current-password"
          error={errors.password ? { message: errors.password } : undefined}
        />
        <AuthSubmitButton pending={isPending} pendingLabel="Signing in…">
          Sign in
        </AuthSubmitButton>
      </form>
    </AuthShell>
  );
}
