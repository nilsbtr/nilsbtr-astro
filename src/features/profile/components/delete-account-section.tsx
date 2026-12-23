import { type ComponentType, useState } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { SessionUser } from "@/lib/auth/client";

import type { DeleteAccountDialogProps } from "./delete-account-dialog";
import { SettingsSection } from "./settings-section";

/** Hardly anyone needs the dialog, so it only arrives with whoever reaches for the button. */
const load = () => import("./delete-account-dialog");
const preload = () => void load().catch(() => {});

/** The way out: erases the account and everything tied to it (Art. 17 GDPR). */
export function DeleteAccountSection({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const [Dialog, setDialog] = useState<ComponentType<DeleteAccountDialogProps> | null>(null);

  async function ask() {
    try {
      const { DeleteAccountDialog } = await load();
      setDialog(() => DeleteAccountDialog);
      setOpen(true);
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <SettingsSection
      title="Delete account"
      description="Permanently erase your account and everything stored with it. This can't be undone."
    >
      <div className="flex justify-end">
        <Button variant="destructive" onPointerEnter={preload} onFocus={preload} onClick={ask}>
          Delete account
        </Button>
      </div>
      {Dialog && <Dialog user={user} open={open} onOpenChange={setOpen} />}
    </SettingsSection>
  );
}
