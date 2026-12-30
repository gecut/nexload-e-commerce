"use client";

import { useState } from "react";

import type { Notice } from "./notice.types";

import { useAccountGate } from "./account-gate.hook.client";
import { readableApiError } from "./api.adapter.client";
import { changeWishlist, useWishlist } from "./wishlist.hook.client";

/** The heart of a product: whether it is on the wishlist, and the press that changes that. A guest is asked to sign in first. */
export function useWishlistHeart(productId: number | string) {
  const isWished = useWishlist(productId);
  const [isPending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const openAccountGate = useAccountGate();

  // After a sign-in the press still means «add», also when the member has the product on the list already.
  async function change(next: boolean) {
    if (isPending) return;
    setPending(true);
    setNotice(null);
    try {
      const result = await changeWishlist(productId, next);

      if (result === "signed-out") {
        openAccountGate({ onSignedIn: () => void change(true), reason: "wishlist" });

        return;
      }
      setNotice({
        text: result === "added" ? "محصول به علاقه‌مندی‌ها اضافه شد." : "محصول از علاقه‌مندی‌ها حذف شد.",
        tone: "info",
      });
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return { isPending, isWished, notice, press: () => change(!isWished) };
}
