import { usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { inviteClient } from "better-invite";

/** For the forms and the profile. The dashboard goes through its server actions instead. */
export const authClient = createAuthClient({
  plugins: [usernameClient(), inviteClient()],
});

export type SessionUser = typeof authClient.$Infer.Session.user;
