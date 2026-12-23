/**
 * Whether a username is still free, or null if the server doesn't say. A plain
 * request, so that a form with this field doesn't need the whole auth client.
 */
export async function isUsernameAvailable(username: string, signal?: AbortSignal) {
  const response = await fetch("/api/auth/is-username-available", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
    signal,
  });
  if (!response.ok) return null;
  const { available } = (await response.json()) as { available?: boolean };
  return available ?? null;
}
