/** Codes the server answers with, for the errors a form explains itself. */

/** The username belongs to someone else. */
export const USERNAME_TAKEN = "USERNAME_IS_ALREADY_TAKEN";
/** The password that confirms a change is wrong. */
export const INVALID_PASSWORD = "INVALID_PASSWORD";
/** Someone who is signed in opened an invite. This one is our own, see `server/invite-only.ts`. */
export const HAS_ACCOUNT = "INVITE_IS_FOR_NEW_ACCOUNTS";
