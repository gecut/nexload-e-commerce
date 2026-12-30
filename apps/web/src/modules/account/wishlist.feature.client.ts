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
  /** The products without a card that the server was asked for: a product that the shop no longer sells stays without one. */
  const askedFor = useRef<ReadonlySet<number | string>>(new Set());
  // The server knows the cards, and the hearts on the page and in the other tabs decide which of them stay.
  const products = wished ? initial.filter(({ id }) => wished.has(id)) : initial;
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isPending, setPending] = useState(false);

  useEffect(() => {
    if (!wished) return;
    const missing = new Set([...wished].filter((id) => initial.every((product) => product.id !== id)));
    const isAsked = [...missing].every((id) => askedFor.current.has(id));

    askedFor.current = missing;
    if (isAsked) return;
    router.refresh();
  }, [initial, router, wished]);

  /** False when the product is still on the list. */
  async function remove(productId: WishlistProduct["id"]): Promise<boolean> {
    if (isPending) return false;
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

  return { clearNotice: () => setNotice(null), isPending, notice, products, remove };
}
