import { FreshVisit } from "@/shared/ui";

import { AuthShell } from "./shell.layout";
import { UnifiedAuthCard } from "./unified-auth-card.comp.client";

/** The sign-in page; the card renders the title, because it follows the step. */
export function SignInRoutePage() {
  return (
    <AuthShell>
      <FreshVisit>
        <UnifiedAuthCard />
      </FreshVisit>
    </AuthShell>
  );
}
