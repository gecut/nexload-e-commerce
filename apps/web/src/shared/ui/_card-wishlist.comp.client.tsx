"use client";

import { Heart } from "@solar-icons/react-perf/category/like/Linear";

import { useWishlistHeart } from "@/shared/lib/client";

type CardWishlistProps = { productId: number | string; productTitle: string };

/** The heart on a product card. It sits above the card's stretched link, so it is its own control. */
export function CardWishlist({ productId, productTitle }: CardWishlistProps) {
  // A failed press leaves the heart as it was; a card has no room for words.
  const { isPending, isWished, press } = useWishlistHeart(productId);

  return (
    <button
      aria-busy={isPending}
      aria-label={isWished ? `حذف ${productTitle} از علاقه‌مندی‌ها` : `افزودن ${productTitle} به علاقه‌مندی‌ها`}
      aria-pressed={isWished}
      className="text-muted pointer-fine:hover:text-danger focus-visible:outline-accent absolute top-1 inset-e-1 z-10 grid size-11 cursor-pointer place-items-center rounded-soft transition-[color,scale] duration-fast ease-standard focus-visible:outline-2 focus-visible:-outline-offset-2 active:scale-[0.97]"
      onClick={() => void press()}
      type="button"
    >
      {/* A 36px disc inside the 44px target: the touch area stays, the image keeps its corner. */}
      <span className="bg-surface grid size-9 place-items-center rounded-soft-sm">
        <Heart className={`size-5 ${isWished ? "fill-danger text-danger" : ""}`} />
      </span>
    </button>
  );
}
