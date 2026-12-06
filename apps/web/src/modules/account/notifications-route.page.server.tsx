import { requireSession } from "@/shared/lib/server";

import { NotificationsPage } from "./notifications.page.client";
import { loadNotifications } from "./profile.service.server";

export async function AccountNotificationsRoutePage() {
  await requireSession("/profile/notifications");

  return <NotificationsPage initial={await loadNotifications(1)} />;
}
