"use client";

import { useEffect, useSyncExternalStore } from "react";

import { createWishlistStore } from "./_wishlist-store.service";
import { browserApi } from "./api.adapter.client";
import { fetchCurrentUser } from "./current-user.service.client";
import { onPageShown } from "./page-shown.util";
import { signedInEvent } from "./signed-in.util";
import { signedOutEvent } from "./signed-out.util";
import { onOtherTab, tellOtherTabs } from "./tabs.service";
import { visitorHint } from "./visitor-hint.util";

export type { WishlistResult } from "./_wishlist-store.service";

const store = createWishlistStore({
  add: (input) => browserApi.wishlist.add(input),
  changed: () => tellOtherTabs("wishlist"),
  currentUser: fetchCurrentUser,
  isGuest: () => !visitorHint(document.cookie).session,
  isShown: () => document.visibilityState === "visible",
  list: async () => ({ productIds: (await browserApi.wishlist.list({})).map(({ id }) => id) }),
  remove: (input) => browserApi.wishlist.remove(input),
});

if (typeof window !== "undefined") {
  window.addEventListener(signedOutEvent, store.signedOut);
  window.addEventListener(signedInEvent, store.signedIn);
  onOtherTab("wishlist", store.changedElsewhere);
  // A page out of the back/forward cache gets the event of a sign-in or sign-out (`session-change.hook.client.ts`).
  onPageShown(() => store.pageShown());
}

/**
 * Puts a product on the visitor's wishlist or takes it off, for every heart on the page and in the other tabs. Say what
 * the visitor wants, not «the other way round»: the page may not know the list yet.
 */
export const changeWishlist = store.change;

/** The products on the wishlist for the list page, or null until they are known. Reads the list again when the page opens. */
export function useWishedProducts(): null | ReadonlySet<number | string> {
  const productIds = useSyncExternalStore(store.subscribe, store.productIds, () => null);

  useEffect(() => store.recheck(), []);

  return productIds;
}

/** Whether a product is on the wishlist; false until the list is known and while the visitor is signed out. */
export function useWishlist(productId: number | string): boolean {
  const isWished = useSyncExternalStore(store.subscribe, () => store.isWished(productId), () => false);

  useEffect(() => store.ensureLoaded(), []);

  return isWished;
}
