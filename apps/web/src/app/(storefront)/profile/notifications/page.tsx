import { NotificationsPage } from "@/modules/profile";
import { loadNotifications } from "@/modules/profile/server";
import { requireSession } from "@/shared/lib/session.server";

export default async function ProfileNotificationsPage() {
  await requireSession("/profile/notifications");

  return <NotificationsPage initial={await loadNotifications(1)} />;
}
