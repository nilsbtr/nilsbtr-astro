import { useCallback, useTransition } from "react";

import { toast } from "sonner";

import { useRouter } from "@/lib/router";

import type { ActionResult } from "../types";

const FAILURE_MESSAGE = "Something went wrong. Please try again.";

/**
 * Runs a dashboard mutation from the browser.
 *
 * `isPending` stays true until the action has answered and the screen shows
 * the data as it is afterwards.
 *
 * Failures are reported in a toast. The exception are failures about single
 * fields, which the calling form shows next to the fields instead.
 */
export function useAdminAction<Args extends unknown[], Data>(
  action: (...args: Args) => Promise<ActionResult<Data>>
) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const run = useCallback(
    (...args: Args) =>
      new Promise<ActionResult<Data>>((resolve) => {
        startTransition(async () => {
          let result: ActionResult<Data>;
          try {
            result = await action(...args);
          } catch {
            // The request itself failed: offline, or the server could not answer.
            result = { ok: false, message: FAILURE_MESSAGE };
          }

          if (!result.ok && !result.fieldErrors) toast.error(result.message);
          resolve(result);
          // Also after a refusal: "that user no longer exists" means the screen was out of date.
          await router.refresh();
        });
      }),
    [action, router]
  );

  return { run, isPending };
}
