/** Tells password managers which account the password in a form belongs to. */
export function AccountHint({ user }: { user: { username?: string | null; email: string } }) {
  return (
    <input
      type="text"
      name="username"
      autoComplete="username"
      value={user.username ?? user.email}
      readOnly
      hidden
    />
  );
}
