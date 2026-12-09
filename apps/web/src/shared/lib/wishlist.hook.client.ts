"use client";

import { ORPCError } from "@orpc/client";
import { useEffect, useSyncExternalStore } from "react";

import { browserApi } from "./api.adapter.client";
import { fetchCurrentUser } from "./current-user.service.client";
import { signedInEvent } from "./signed-in.util";
import { signedOutEvent } from "./signed-out.util";
import { singleFlight } from "./single-flight.util";

/** `null`: not known yet, or the visitor is signed out. */
let wishedIds: ReadonlySet<number | string> | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

// One list request per page, however many hearts are on it. The shared `auth.me` probe comes
// first, so a signed-out visitor makes no list request: the hearts stay unknown.
const load = singleFlight(async () => {
  try {
    await fetchCurrentUser();
    const items = await browserApi.wishlist.list({});
    wishedIds = new Set(items.map((item) => item.id));
  } catch {
    wishedIds = null;
  }
  loaded = true;
  emit();
});

if (typeof window !== "undefined") {
  window.addEventListener(signedOutEvent, () => {
    wishedIds = null;
    emit();
  });
  // A guest's hearts were never loaded; the member's list replaces them as soon as the session starts.
  window.addEventListener(signedInEvent, () => {
    void load();
  });
}

export type WishlistToggleResult = "added" | "removed" | "signed-out";

/**
 * The wished state of one product, shared by every heart on the page. `wished` is `null` until
 * the list is known or while the visitor is signed out.
 */
export function useWishlist(productId: number | string) {
  const ids = useSyncExternalStore(subscribe, () => wishedIds, () => null);

  useEffect(() => {
    if (!loaded) void load();
  }, []);

  async function toggle(): Promise<WishlistToggleResult> {
    try {
      const { wished } = await browserApi.wishlist.toggle({ productId });
      const next = new Set(wishedIds ?? []);

      if (wished) next.add(productId);
      else next.delete(productId);
      wishedIds = next;
      emit();

      return wished ? "added" : "removed";
    } catch (error) {
      if (error instanceof ORPCError && error.code === "UNAUTHORIZED") return "signed-out";
      throw error;
    }
  }

  /**
   * Adds the product and never removes it: the action to repeat after a sign-in. The API only
   * toggles, and the member may have wished this product on another device, so the list is
   * loaded first and a product already on it stays.
   */
  async function wish(): Promise<WishlistToggleResult> {
    await load();
    if (wishedIds?.has(productId)) return "added";

    return toggle();
  }

  return { toggle, wish, wished: ids ? ids.has(productId) : null };
}
