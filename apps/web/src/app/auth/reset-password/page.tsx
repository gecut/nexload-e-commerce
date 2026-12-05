import { Suspense } from "react";

import { AuthShell, PasswordResetForm } from "@/modules/auth";

export default function ResetPasswordPage() {
  return (
    <AuthShell description="پس از تأیید شماره موبایل، رمز جدید ذخیره می‌شود." title="تنظیم رمز عبور">
      <Suspense fallback={<div className="h-48 motion-safe:animate-pulse rounded-control bg-surface-secondary/40" />}>
        <PasswordResetForm />
      </Suspense>
    </AuthShell>
  );
}
