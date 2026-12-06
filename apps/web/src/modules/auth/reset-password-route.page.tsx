import { Suspense } from "react";

import { PasswordResetForm } from "./password-reset-form.comp.client";
import { AuthShell } from "./shell.layout";

export function ResetPasswordRoutePage() {
  return (
    <AuthShell description="پس از تأیید شماره موبایل، رمز جدید ذخیره می‌شود." title="تنظیم رمز عبور">
      <Suspense fallback={<div className="h-48 motion-safe:animate-pulse rounded-control bg-surface-secondary/40" />}>
        <PasswordResetForm />
      </Suspense>
    </AuthShell>
  );
}
