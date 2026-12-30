import { requireSession } from "@/shared/lib/server";
import { FreshVisit } from "@/shared/ui";

import { ProfileOverview } from "./overview.page.client";
import { loadProfileOverview } from "./profile.service.server";

export async function AccountOverviewRoutePage() {
  const user = await requireSession("/profile");

  return (
    <FreshVisit memberId={user.id}>
      <ProfileOverview initial={await loadProfileOverview(user)} />
    </FreshVisit>
  );
}
