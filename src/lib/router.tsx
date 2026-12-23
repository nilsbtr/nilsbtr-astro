import { type ComponentProps, useSyncExternalStore } from "react";

/**
 * A router for the signed-in area. The dashboard is one island whose pages
 * swap in place, so dialogs and toasts outlive a navigation. It registers
 * itself here as the handler for its own routes; every other address is an
 * ordinary page load.
 */
export type NavigateOptions = { replace?: boolean; scroll?: boolean };

type RouteHandler = {
  /** Whether an address belongs to the island that is on screen. */
  owns: (url: URL) => boolean;
  /** Shows the page at an address. Resolves once it is on screen. */
  load: (url: URL) => Promise<void>;
};

let handler: RouteHandler | null = null;

const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

export function registerRoutes(next: RouteHandler) {
  handler = next;

  const onPopState = () => {
    notify();
    void next.load(new URL(window.location.href));
  };
  window.addEventListener("popstate", onPopState);

  return () => {
    if (handler === next) handler = null;
    window.removeEventListener("popstate", onPopState);
  };
}

export async function navigate(
  href: string,
  { replace = false, scroll = true }: NavigateOptions = {}
) {
  const url = new URL(href, window.location.href);

  if (!handler?.owns(url)) {
    if (replace) window.location.replace(url);
    else window.location.assign(url);
    return;
  }

  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
  notify();

  await handler.load(url);
  if (scroll) window.scrollTo({ top: 0, behavior: "instant" });
}

const router = {
  push: (href: string, options?: NavigateOptions) => navigate(href, options),
  replace: (href: string, options?: NavigateOptions) =>
    navigate(href, { ...options, replace: true }),
  /** Reads the current page's data again, leaving everything else as it is. */
  refresh: async () => {
    if (handler) await handler.load(new URL(window.location.href));
  },
};

export function useRouter() {
  return router;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

/** The current path. `serverPathname` is what the server renders with. */
export function usePathname(serverPathname = "") {
  return useSyncExternalStore(
    subscribe,
    () => window.location.pathname,
    () => serverPathname
  );
}

/** An anchor that stays inside the island when its target belongs to it. */
export function Link({ href, onClick, ...props }: ComponentProps<"a"> & { href: string }) {
  return (
    <a
      href={href}
      onClick={(event) => {
        onClick?.(event);
        const opensElsewhere =
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
        if (event.defaultPrevented || opensElsewhere || props.target || props.download) return;
        if (!handler?.owns(new URL(href, window.location.href))) return;

        event.preventDefault();
        void navigate(href);
      }}
      {...props}
    />
  );
}
