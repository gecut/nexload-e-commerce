import type { Metadata } from "next";

import { Suspense } from "react";

import { AuthFormSkeleton } from "./_form.skeleton";
import { PasswordResetForm } from "./password-reset-form.comp.client";
import { AuthShell } from "./shell.layout";

export const resetPasswordRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  title: "ساختن رمز عبور",
};

export function ResetPasswordRoutePage() {
  return (
    <AuthShell
      heading={{
        description:
          "کد تأیید به شماره‌تان پیامک می‌شود؛ بعد رمز جدید را می‌سازید.",
        title: "ساختن رمز عبور",
      }}
    >
      <Suspense fallback={<AuthFormSkeleton />}>
        <PasswordResetForm />
      </Suspense>
    </AuthShell>
  );
}
