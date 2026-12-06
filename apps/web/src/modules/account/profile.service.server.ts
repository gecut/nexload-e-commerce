import "server-only";

import type { SessionUser } from "@/shared/lib/server";

import { notificationsPageSize } from "@/shared/lib";
import { serverApi } from "@/shared/lib/server";

import type { AccountAddress, NotificationsResult, ProfileOverviewData, WishlistProduct } from "./profile.types";

/** The profile summary for the signed-in `user`; `auth.me` is already made by `requireSession`. */
export async function loadProfileOverview(user: SessionUser): Promise<ProfileOverviewData> {
  const api = await serverApi();
  const [addresses, orders, wishlist, unread] = await Promise.all([
    api.customers.listAddresses({}),
    api.orders.list({ page: 1, pageSize: 1 }),
    api.wishlist.list({}),
    api.notifications.unreadCount({}),
  ]);

  return {
    addressCount: addresses.length,
    latestOrder: orders.items[0] ?? null,
    unreadCount: unread.count,
    user,
    wishlistCount: wishlist.length,
  };
}

export async function loadAddresses(): Promise<AccountAddress[]> {
  return (await serverApi()).customers.listAddresses({});
}

export async function loadNotifications(page: number): Promise<NotificationsResult> {
  return (await serverApi()).notifications.list({ page, pageSize: notificationsPageSize });
}

export async function loadWishlist(): Promise<WishlistProduct[]> {
  return (await serverApi()).wishlist.list({});
}
