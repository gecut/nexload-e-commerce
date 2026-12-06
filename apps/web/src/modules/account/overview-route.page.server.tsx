import { requireSession } from "@/shared/lib/server";

import { ProfileOverview } from "./overview.page.client";
import { loadProfileOverview } from "./profile.service.server";

export async function AccountOverviewRoutePage() {
  const user = await requireSession("/profile");

  return <ProfileOverview initial={await loadProfileOverview(user)} />;
}
