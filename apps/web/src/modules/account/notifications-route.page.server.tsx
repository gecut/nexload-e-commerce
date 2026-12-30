import { requireSession } from "@/shared/lib/server";
import { FreshVisit } from "@/shared/ui";

import { NotificationsPage } from "./notifications.page.client";
import { loadNotifications } from "./profile.service.server";

export async function AccountNotificationsRoutePage() {
  const { id: memberId } = await requireSession("/profile/notifications");

  return (
    <FreshVisit memberId={memberId}>
      <NotificationsPage initial={await loadNotifications(1)} />
    </FreshVisit>
  );
}
