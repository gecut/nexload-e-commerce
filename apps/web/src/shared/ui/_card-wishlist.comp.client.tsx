"use client";

import { Heart } from "@solar-icons/react-perf/category/like/Linear";
import { useState } from "react";

import { useAccountGate, useWishlist } from "@/shared/lib/client";

type CardWishlistProps = { productId: number | string; productTitle: string };

/** The heart on a product card. It sits above the card's stretched link, so it is its own control. */
export function CardWishlist({ productId, productTitle }: CardWishlistProps) {
  const { toggle, wish, wished } = useWishlist(productId);
  const [pending, setPending] = useState(false);
  const openAccountGate = useAccountGate();

  // `run` is `toggle` for a press, and `wish` after a sign-in: that one only adds, so a product the
  // member already wished elsewhere is not taken off the list.
  async function press(run: typeof toggle = toggle) {
    if (pending) return;
    setPending(true);
    try {
      if ((await run()) === "signed-out") openAccountGate({ onSignedIn: () => void press(wish), reason: "wishlist" });
    } catch {
      // The API client logged the failure; the heart keeps its last known state.
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      aria-busy={pending}
      aria-label={wished ? `حذف ${productTitle} از علاقه‌مندی‌ها` : `افزودن ${productTitle} به علاقه‌مندی‌ها`}
      aria-pressed={wished ?? false}
      className="text-muted pointer-fine:hover:text-danger focus-visible:outline-accent absolute top-1 inset-e-1 z-10 grid size-11 cursor-pointer place-items-center rounded-soft transition-[color,scale] duration-fast ease-standard focus-visible:outline-2 focus-visible:-outline-offset-2 active:scale-[0.97]"
      onClick={() => void press()}
      type="button"
    >
      {/* A 36px disc inside the 44px target: the touch area stays, the image keeps its corner. */}
      <span className="bg-surface grid size-9 place-items-center rounded-soft-sm">
        <Heart className={`size-5 ${wished ? "fill-danger text-danger" : ""}`} />
      </span>
    </button>
  );
}
