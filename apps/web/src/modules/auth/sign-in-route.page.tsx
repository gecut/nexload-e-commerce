import { Suspense } from "react";

import { AuthFormSkeleton } from "./_form.skeleton";
import { AuthShell } from "./shell.layout";
import { UnifiedAuthCard } from "./unified-auth-card.comp.client";

/** The sign-in page; the card renders the title, because it follows the step. */
export function SignInRoutePage() {
  return (
    <AuthShell>
      <Suspense fallback={<AuthFormSkeleton withHeading />}>
        <UnifiedAuthCard />
      </Suspense>
    </AuthShell>
  );
}
