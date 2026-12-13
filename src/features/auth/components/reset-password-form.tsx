"use client";

import { useRouter } from "next/navigation";
import {
  AuthShell,
  PasswordRequirementsHint,
  ResetPasswordForm as SharedResetPasswordForm,
  authErrorMessage,
} from "@merqo/ui";
import { Wordmark } from "@/components/landing/wordmark";
import { createClient } from "@/lib/supabase/client";

// Reached from the password-reset email: /auth/callback establishes a recovery
// session and forwards here. The password is updated on that session, then the
// user lands in their dashboard.
export function ResetPasswordForm() {
  const router = useRouter();

  return (
    <AuthShell
      wordmark={<Wordmark className="text-3xl" />}
      title="Choose a new password"
      subtitle="Enter it twice to confirm."
    >
      <SharedResetPasswordForm
        minLength={8}
        maxLength={72}
        tooShortMessage="Use between 8 and 72 characters."
        tooLongMessage="Use between 8 and 72 characters."
        submitLabel="Update password"
        pendingLabel="Saving…"
        passwordLabelSlot={<PasswordRequirementsHint />}
        mapErrorObject={(error) => authErrorMessage(error, "update")}
        onSubmit={async (password) => {
          const { error } = await createClient().auth.updateUser({ password });
          if (error) {
            console.error("Password update failed", error);
            return { error };
          }
          router.push("/dashboard");
          router.refresh();
        }}
      />
    </AuthShell>
  );
}
