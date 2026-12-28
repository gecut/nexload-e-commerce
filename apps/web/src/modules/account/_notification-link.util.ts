import { getSafeReturnUrl } from "@/shared/lib";

import type { NotificationsResult } from "./profile.types";

type Notification = NotificationsResult["items"][number];

/** Where a notification leads inside the shop, or null when it has no such address. */
export function notificationLink({
  actionUrl,
  type,
}: Pick<Notification, "actionUrl" | "type">): null | {
  href: string;
  label: string;
} {
  const href = getSafeReturnUrl(actionUrl);

  if (!href) return null;
  // The reply of the shop stands in the return requests, below the items of the order.
  if (type === "return-approved" || type === "return-rejected")
    return { href: `${href}#returns`, label: "مشاهده پاسخ" };

  return { href, label: "مشاهده جزئیات" };
}
