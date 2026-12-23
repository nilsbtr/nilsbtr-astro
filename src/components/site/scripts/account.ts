import { onAccountChange } from "@/lib/auth/account-event";
import { ADMIN_ROLE, hasRole } from "@/lib/auth/roles";

type SessionUser = {
  id: string;
  name: string;
  username?: string | null;
  role?: string | null;
};

const find = <T extends HTMLElement>(name: string) =>
  document.querySelector<T>(`[data-account-${name}]`);

/** Runs once the page has nothing better to do. */
function whenIdle(task: () => void) {
  if ("requestIdleCallback" in window) requestIdleCallback(task, { timeout: 2000 });
  else setTimeout(task, 300);
}

async function show(user: SessionUser) {
  const handle = find("handle");
  const name = find("name");
  if (name) name.textContent = user.name;
  if (handle) handle.textContent = user.username ? `@${user.username}` : "";
  find("admin")?.toggleAttribute("hidden", !hasRole(user.role, ADMIN_ROLE));
  find("link")?.setAttribute("hidden", "");
  find("button")?.removeAttribute("hidden");

  // The avatar generator is large, so only signed-in visitors load it.
  const { createAvatarUri, getAvatarSeed } = await import("@/lib/avatar");
  const avatar = find("avatar");
  if (avatar) avatar.style.backgroundImage = `url("${createAvatarUri(getAvatarSeed(user))}")`;
}

async function load() {
  try {
    const response = await fetch("/api/auth/get-session");
    const session = (await response.json()) as { user: SessionUser } | null;
    if (session) await show(session.user);
  } catch {
    // Offline, or the server is unavailable: everything stays as it is.
  }
}

/** Shows the account menu, and takes the sign-in link away, when the visitor is signed in. */
export function initAccount() {
  // The projects page shows the homepage in a frame, without its header.
  if (window.top !== window) return;

  whenIdle(load);
  onAccountChange(load);

  document.querySelector("[data-sign-out]")?.addEventListener("click", async () => {
    await fetch("/api/auth/sign-out", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    window.location.assign("/");
  });
}
