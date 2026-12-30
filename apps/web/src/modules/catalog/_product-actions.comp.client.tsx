"use client";

import type { ReactNode } from "react";

import { Button, cn } from "@heroui/react";
import { Heart } from "@solar-icons/react-perf/category/like/Linear";
import { Bag } from "@solar-icons/react-perf/category/shopping/Linear";
import { match } from "ts-pattern";

import { cartFocusReturnProps } from "@/modules/carts";
import { useWishlistHeart } from "@/shared/lib/client";
import { LinkButton, StatusMessage, SubmitButton } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";
import type { ProductPurchase } from "./product-purchase.feature.client";

/**
 * `add`: the add button and the wishlist heart. `in-cart`: checkout and the heart.
 * `out-of-stock`: the wishlist alone, with its label, so the visitor can still keep the product.
 */
type ProductCommand =
  | { checkout: ProductPurchase["checkout"]; mode: "in-cart" }
  | { isAdding: boolean; mode: "add"; onAdd: () => void }
  | { mode: "out-of-stock" };

export type ProductActionsProps = ProductCommand & {
  productId: AwaitedProduct["id"];
  purchaseMessage: ReactNode;
};

const primaryActionClass =
  "min-h-control-lg min-w-0 flex-1 whitespace-nowrap rounded-soft type-body font-semibold flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.97] transition-transform duration-fast ease-standard";

/** The command row: one accent action and the wishlist heart beside it. */
export function ProductActions({ productId, purchaseMessage, ...command }: ProductActionsProps) {
  const { isPending: isWishPending, isWished, notice: wishNotice, press: pressHeart } = useWishlistHeart(productId);
  const isOutOfStock = command.mode === "out-of-stock";

  const wishLabel = isWished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها";

  return (
    <div className="grid gap-3">
      <div className="flex items-stretch gap-2">
        {match(command)
          .with({ mode: "in-cart" }, ({ checkout }) => (
            <LinkButton
              className={primaryActionClass}
              href={checkout.href}
              onClick={checkout.run}
              {...cartFocusReturnProps("replacement")}
            >
              <Bag aria-hidden="true" className="size-5 shrink-0" />
              <span>تکمیل خرید</span>
            </LinkButton>
          ))
          .with({ mode: "add" }, ({ isAdding, onAdd }) => (
            <SubmitButton
              className={primaryActionClass}
              isPending={isAdding}
              onPress={onAdd}
              pendingLabel="در حال افزودن…"
              type="button"
            >
              <Bag aria-hidden="true" className="size-5 shrink-0" />
              <span>افزودن به سبد</span>
            </SubmitButton>
          ))
          .with({ mode: "out-of-stock" }, () => null)
          .exhaustive()}

        {/* Flat language: a soft surface-secondary square, one step darker on a fine-pointer hover. */}
        <Button
          aria-label={isOutOfStock ? undefined : wishLabel}
          aria-pressed={isWished}
          className={cn(
            "min-h-control-lg rounded-soft duration-fast ease-standard flex shrink-0 cursor-pointer items-center justify-center gap-2 transition-[background-color,color,scale] active:scale-[0.97]",
            isOutOfStock ? "flex-1 px-4" : "min-w-control-lg",
            isWished
              ? "tone-danger pointer-fine:hover:bg-danger/20"
              : "bg-surface-secondary text-muted pointer-fine:hover:bg-surface-tertiary pointer-fine:hover:text-danger",
          )}
          isPending={isWishPending}
          onPress={() => void pressHeart()}
          variant="secondary"
        >
          <Heart
            aria-hidden="true"
            className={cn("size-5.5", isWished && "fill-danger text-danger")}
          />
          {isOutOfStock ? (
            <span className="type-body font-semibold">{wishLabel}</span>
          ) : null}
        </Button>
      </div>

      {purchaseMessage}

      {wishNotice ? (
        <StatusMessage tone={wishNotice.tone}>
          {wishNotice.text}
        </StatusMessage>
      ) : null}
    </div>
  );
}
