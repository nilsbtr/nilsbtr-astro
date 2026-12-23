import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AccountHint } from "@/components/shared/account-hint";
import { FormError } from "@/components/shared/form-error";
import { PasswordField } from "@/components/shared/password-field";
import { SubmitButton } from "@/components/shared/submit-button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { type SessionUser, authClient } from "@/lib/auth/client";
import { INVALID_PASSWORD } from "@/lib/auth/error-codes";
import { useRouter } from "@/lib/router";

import { type DeleteAccountValues, deleteAccountSchema } from "../schemas";

export type DeleteAccountDialogProps = {
  user: SessionUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Asks for the password once more, then erases the account for good. */
export function DeleteAccountDialog({ user, open, onOpenChange }: DeleteAccountDialogProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DeleteAccountValues>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: "" },
  });

  async function onSubmit({ password }: DeleteAccountValues) {
    setServerError(null);

    // The session signal stays off, so this page doesn't notice the sign-out and
    // send the visitor to the login screen before they are told it worked.
    const { error } = await authClient.deleteUser({
      password,
      fetchOptions: { disableSignal: true },
    });

    if (error?.code === INVALID_PASSWORD) {
      setError("password", { message: "That password is incorrect." }, { shouldFocus: true });
      return;
    }

    if (error) {
      setServerError(error.message ?? "Failed to delete your account.");
      return;
    }

    toast.success("Your account has been deleted.");
    await new Promise((resolve) => setTimeout(resolve, 1200));
    router.replace("/");
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (isSubmitting) return;
        if (!nextOpen) {
          reset();
          setServerError(null);
        }
        onOpenChange(nextOpen);
      }}
    >
      <AlertDialogContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              Your profile, sessions and sign-in details are erased right away and can&apos;t be
              recovered. Enter your password to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-4">
            <AccountHint user={user} />
            {serverError && <FormError>{serverError}</FormError>}
            <PasswordField
              id="delete-account-password"
              label="Password"
              autoComplete="current-password"
              error={errors.password}
              {...register("password")}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={isSubmitting}>
              Cancel
            </AlertDialogCancel>
            <SubmitButton variant="destructive" pending={isSubmitting} pendingLabel="Deleting…">
              Delete account
            </SubmitButton>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
