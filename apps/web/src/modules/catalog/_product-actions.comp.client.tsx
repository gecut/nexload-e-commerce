"use client";

import type { ReactNode } from "react";

import { Button, cn } from "@heroui/react";
import { Heart } from "@solar-icons/react-perf/category/like/Linear";
import { Bag } from "@solar-icons/react-perf/category/shopping/Linear";
import { useState } from "react";
import { match } from "ts-pattern";

import type { StatusMessageState } from "@/shared/ui";

import { cartFocusReturnProps, CheckoutLink } from "@/modules/carts";
import { readableApiError, useAccountGate, useWishlist } from "@/shared/lib/client";
import { StatusMessage, SubmitButton } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

/**
 * `add`: the add button and the wishlist heart. `in-cart`: checkout and the heart.
 * `out-of-stock`: the wishlist alone, with its label, so the visitor can still keep the product.
 */
export type ProductActionsMode = "add" | "in-cart" | "out-of-stock";

export type ProductActionsProps = {
  isAdding: boolean;
  mode: ProductActionsMode;
  onAdd: () => void;
  productId: AwaitedProduct["id"];
  purchaseMessage: ReactNode;
};

const primaryActionClass =
  "min-h-control-lg min-w-0 flex-1 whitespace-nowrap rounded-soft type-body font-semibold flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.97] transition-transform duration-fast ease-standard";

/** The command row: one accent action and the wishlist heart beside it. */
export function ProductActions({
  isAdding,
  mode,
  onAdd,
  productId,
  purchaseMessage,
}: ProductActionsProps) {
  const [wishPending, setWishPending] = useState(false);
  const [wishMessage, setWishMessage] = useState<StatusMessageState | null>(
    null,
  );
  const { toggle, wish, wished } = useWishlist(productId);
  const openAccountGate = useAccountGate();
  const isOutOfStock = mode === "out-of-stock";

  // `run` is `toggle` for a press, and `wish` after a sign-in: that one only adds, so a product the
  // member already wished elsewhere is not taken off the list.
  async function toggleWishlist(run: typeof toggle = toggle) {
    setWishPending(true);
    setWishMessage(null);
    try {
      const result = await run();

      if (result === "signed-out") {
        openAccountGate({ onSignedIn: () => void toggleWishlist(wish), reason: "wishlist" });

        return;
      }
      setWishMessage({
        text:
          result === "added"
            ? "محصول به علاقه‌مندی‌ها اضافه شد."
            : "محصول از علاقه‌مندی‌ها حذف شد.",
        tone: "info",
      });
    } catch (error) {
      setWishMessage({ text: readableApiError(error), tone: "danger" });
    } finally {
      setWishPending(false);
    }
  }

  const wishLabel = wished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها";

  return (
    <div className="grid gap-3">
      <div className="flex items-stretch gap-2">
        {match(mode)
          .with("in-cart", () => (
            <CheckoutLink
              className={primaryActionClass}
              {...cartFocusReturnProps("replacement")}
            >
              <Bag aria-hidden="true" className="size-5 shrink-0" />
              <span>تکمیل خرید</span>
            </CheckoutLink>
          ))
          .with("add", () => (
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
          .with("out-of-stock", () => null)
          .exhaustive()}

        {/* Flat language: a soft surface-secondary square, one step darker on a fine-pointer hover. */}
        <Button
          aria-label={isOutOfStock ? undefined : wishLabel}
          aria-pressed={wished ?? false}
          className={cn(
            "min-h-control-lg rounded-soft duration-fast ease-standard flex shrink-0 cursor-pointer items-center justify-center gap-2 transition-[background-color,color,scale] active:scale-[0.97]",
            isOutOfStock ? "flex-1 px-4" : "min-w-control-lg",
            wished
              ? "tone-danger pointer-fine:hover:bg-danger/20"
              : "bg-surface-secondary text-muted pointer-fine:hover:bg-surface-tertiary pointer-fine:hover:text-danger",
          )}
          isPending={wishPending}
          onPress={() => void toggleWishlist()}
          variant="secondary"
        >
          <Heart
            aria-hidden="true"
            className={cn("size-5.5", wished && "fill-danger text-danger")}
          />
          {isOutOfStock ? (
            <span className="type-body font-semibold">{wishLabel}</span>
          ) : null}
        </Button>
      </div>

      {purchaseMessage}

      {wishMessage ? (
        <StatusMessage tone={wishMessage.tone}>
          {wishMessage.text}
        </StatusMessage>
      ) : null}
    </div>
  );
}
