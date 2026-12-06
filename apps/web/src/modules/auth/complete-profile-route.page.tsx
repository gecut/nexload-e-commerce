import { Suspense } from "react";

import { CompleteProfileForm } from "./complete-profile-form.comp.client";
import { AuthShell } from "./shell.layout";

export function CompleteProfileRoutePage() {
  return (
    <AuthShell description="برای نمایش درست سفارش‌ها، نام خود را تکمیل کنید." title="تکمیل حساب">
      <Suspense fallback={<div className="h-48 motion-safe:animate-pulse rounded-control bg-surface-secondary/40" />}>
        <CompleteProfileForm />
      </Suspense>
    </AuthShell>
  );
}
