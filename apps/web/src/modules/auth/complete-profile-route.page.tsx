import type { Metadata } from "next";

import { Suspense } from "react";

import { AuthFormSkeleton } from "./_form.skeleton";
import { CompleteProfileForm } from "./complete-profile-form.comp.client";
import { AuthShell } from "./shell.layout";

export const completeProfileRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  title: "تکمیل حساب",
};

export function CompleteProfileRoutePage() {
  return (
    <AuthShell
      heading={{
        description: "نام شما روی سفارش‌ها و فاکتورها می‌آید.",
        title: "نام‌تان را بنویسید",
      }}
    >
      <Suspense fallback={<AuthFormSkeleton fields={2} isPaired />}>
        <CompleteProfileForm />
      </Suspense>
    </AuthShell>
  );
}
