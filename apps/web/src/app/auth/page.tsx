import { Suspense } from "react";

import { AuthShell, UnifiedAuthCard } from "@/modules/auth";

export default function AuthenticationPage() {
  return (
    <AuthShell
      description="برای دسترسی به حساب کاربری و سفارش‌ها، وارد شوید یا ثبت‌نام کنید."
      title="ورود یا ثبت‌نام"
    >
      <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-surface-secondary/40" />}>
        <UnifiedAuthCard />
      </Suspense>
    </AuthShell>
  );
}
