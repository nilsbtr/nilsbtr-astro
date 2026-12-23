import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { AccountHint } from "@/components/shared/account-hint";
import { FormError } from "@/components/shared/form-error";
import { PasswordField } from "@/components/shared/password-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { type SessionUser, authClient } from "@/lib/auth/client";
import { INVALID_PASSWORD } from "@/lib/auth/error-codes";
import { PASSWORD_HINT } from "@/lib/auth/schemas";

import { type PasswordValues, passwordSchema } from "../schemas";
import { SettingsSection } from "./settings-section";

/** Changes the password, after confirming the current one. */
export function PasswordForm({ user }: { user: SessionUser }) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", revokeOtherSessions: true },
  });

  async function onSubmit(values: PasswordValues) {
    setServerError(null);

    const { error } = await authClient.changePassword(values);

    if (error?.code === INVALID_PASSWORD) {
      setError(
        "currentPassword",
        { message: "That password is incorrect." },
        { shouldFocus: true }
      );
      return;
    }

    if (error) {
      setServerError(error.message ?? "Failed to update password.");
      return;
    }

    reset();
    toast.success("Password updated.");
  }

  return (
    <SettingsSection
      title="Password"
      description="Confirm your current password to choose a new one."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
        <AccountHint user={user} />
        {serverError && <FormError>{serverError}</FormError>}
        <PasswordField
          id="current-password"
          label="Current password"
          autoComplete="current-password"
          error={errors.currentPassword}
          {...register("currentPassword")}
        />
        <PasswordField
          id="new-password"
          label="New password"
          description={PASSWORD_HINT}
          autoComplete="new-password"
          error={errors.newPassword}
          {...register("newPassword")}
        />
        <Controller
          control={control}
          name="revokeOtherSessions"
          render={({ field }) => (
            <Label className="mt-1 font-normal">
              <Checkbox checked={field.value} onCheckedChange={field.onChange} />
              Sign out of all other devices
            </Label>
          )}
        />
        <div className="mt-2 flex justify-end">
          <SubmitButton pending={isSubmitting} pendingLabel="Updating…">
            Update password
          </SubmitButton>
        </div>
      </form>
    </SettingsSection>
  );
}
