import { NotificationsPage } from "@/modules/account";
import { loadNotifications } from "@/modules/account/server";
import { requireSession } from "@/shared/lib/server";

export default async function ProfileNotificationsPage() {
  await requireSession("/profile/notifications");

  return <NotificationsPage initial={await loadNotifications(1)} />;
}
