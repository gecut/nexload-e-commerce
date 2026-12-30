import type { Metadata } from "next";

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
      <CompleteProfileForm />
    </AuthShell>
  );
}
