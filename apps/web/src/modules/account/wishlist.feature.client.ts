"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { Notice } from "@/shared/lib";

import { changeWishlist, readableApiError, useWishedProducts } from "@/shared/lib/client";

import type { WishlistProduct } from "./profile.types";

/** The wishlist page: the products that are still on the list, and taking one off. */
export function useAccountWishlist(initial: WishlistProduct[]) {
  const router = useRouter();
  const wished = useWishedProducts();
  const refreshedFor = useRef<typeof wished>(null);
  // The server knows the cards, and the hearts on the page and in the other tabs decide which of them stay.
  const products = wished ? initial.filter(({ id }) => wished.has(id)) : initial;
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isPending, setPending] = useState(false);

  useEffect(() => {
    // Once for each list: a product that the shop no longer sells is on the list but has no card.
    if (!wished || refreshedFor.current === wished) return;
    if ([...wished].every((id) => initial.some((product) => product.id === id))) return;
    refreshedFor.current = wished;
    router.refresh();
  }, [initial, router, wished]);

  /** False when the product is still on the list. */
  async function remove(productId: WishlistProduct["id"]): Promise<boolean> {
    setPending(true);
    setNotice(null);
    try {
      // The server sends the visitor of an ended session to the sign-in page.
      if ((await changeWishlist(productId, false)) === "signed-out") router.refresh();

      return true;
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });

      return false;
    } finally {
      setPending(false);
    }
  }

  return { isPending, notice, products, remove };
}
