import { Suspense } from "react";

import { AuthShell, UnifiedAuthCard } from "@/modules/auth";

export default function AuthenticationPage() {
  return (
    <AuthShell
      description="برای دسترسی به حساب کاربری و سفارش‌ها، وارد شوید یا ثبت‌نام کنید."
      title="ورود یا ثبت‌نام"
    >
      <Suspense fallback={<div className="h-64 motion-safe:animate-pulse rounded-control bg-surface-secondary/40" />}>
        <UnifiedAuthCard />
      </Suspense>
    </AuthShell>
  );
}
