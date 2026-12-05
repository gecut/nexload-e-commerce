"use client";

import type { ReactNode } from "react";

import { Button } from "@heroui/react";
import { useClipboard } from "@reactuses/core/useClipboard";
import { useTimeout } from "@reactuses/core/useTimeout";
import { Heart as HeartIcon } from "@solar-icons/react-perf/category/like/Linear";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import {
  CheckCircle as CheckIcon,
  ShareCircle as ShareIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import { useEffect, useState } from "react";
import { match } from "ts-pattern";

import type { StatusMessageState } from "@/shared/ui/status-message";

import { cartFocusReturnProps } from "@/modules/cart";
import { api, readableApiError } from "@/shared/lib/api.client";
import { SubmitButton } from "@/shared/ui/form-controls";
import { LinkButton } from "@/shared/ui/link-button";
import { StatusMessage } from "@/shared/ui/status-message";

import type { AwaitedProduct } from "./types";

/**
 * `add`: the add button. `in-cart`: checkout and view-cart actions with
 * icon-only wishlist and share. `out-of-stock`: wishlist and share only.
 */
export type ProductActionsMode = "add" | "in-cart" | "out-of-stock";

export type ProductActionsProps = {
  isAdding: boolean;
  mode: ProductActionsMode;
  onAdd: () => void;
  onOpenCart: () => void;
  productId: AwaitedProduct["id"];
  productTitle: string;
  purchaseMessage: ReactNode;
};

const primaryActionClass =
  "w-full sm:flex-1 min-h-12 sm:min-h-control-lg rounded-control type-body font-semibold shadow-surface hover:shadow-raised active:scale-[0.98] transition flex items-center justify-center gap-2.5 cursor-pointer";

/** The command dock: add to cart or checkout, then wishlist and share. */
export function ProductActions({
  isAdding,
  mode,
  onAdd,
  onOpenCart,
  productId,
  productTitle,
  purchaseMessage,
}: ProductActionsProps) {
  const [wishPending, setWishPending] = useState(false);
  const [wishMessage, setWishMessage] = useState<StatusMessageState | null>(
    null,
  );
  const [wished, setWished] = useState<boolean | null>(null);
  const [, copyToClipboard] = useClipboard();
  const [copied, startCopiedTimer] = useTimeout(2500, { immediate: false });

  useEffect(() => {
    let active = true;
    void api.wishlist
      .list({})
      .then((items) => {
        if (active) setWished(items.some((item) => item.id === productId));
      })
      // A signed-out visitor gets 401 here, which is expected: the heart stays
      // unknown. The API client already logged the request, so nothing is logged again.
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [productId]);

  async function toggleWishlist() {
    setWishPending(true);
    setWishMessage(null);
    try {
      const result = await api.wishlist.toggle({ productId });
      setWished(result.wished);
      setWishMessage({
        text: result.wished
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

  async function handleShare() {
    if (typeof window === "undefined") return;
    try {
      if ("share" in navigator) {
        await navigator.share({
          title: productTitle,
          url: window.location.href,
        });
      } else {
        await copyToClipboard(window.location.href);
        startCopiedTimer();
      }
    } catch {
      // Ignored if cancelled
    }
  }

  const isInCart = mode === "in-cart";
  const shape = isInCart
    ? "size-12 sm:size-control-lg shrink-0 active:scale-90"
    : "flex-1 sm:flex-initial sm:size-control-lg min-h-12 gap-2 active:scale-95";
  const base = `${shape} rounded-control border transition duration-base cursor-pointer flex items-center justify-center`;
  const idle =
    "bg-surface-secondary/50 border-border/80 text-muted hover:border-border hover:bg-surface-secondary";

  return (
    <div className="border-border/70 grid gap-3 border-t pt-4">
      <div className="flex flex-col items-stretch gap-2.5 sm:flex-row">
        {match(mode)
          .with("in-cart", () => (
            <LinkButton
              className={primaryActionClass}
              {...cartFocusReturnProps("replacement")}
              href="/checkout"
            >
              <BagIcon aria-hidden="true" className="size-5 shrink-0" />
              <span>تکمیل خرید و تسویه حساب</span>
            </LinkButton>
          ))
          .with("add", () => (
            <SubmitButton
              className={primaryActionClass}
              isPending={isAdding}
              onPress={onAdd}
              pendingLabel="در حال افزودن به سبد…"
              type="button"
            >
              <BagIcon className="size-5 shrink-0" />
              <span>افزودن به سبد خرید</span>
            </SubmitButton>
          ))
          .with("out-of-stock", () => null)
          .exhaustive()}

        {/* Secondary Actions on mobile line 2, unified inline on desktop */}
        <div className="gap-inline flex items-stretch sm:contents">
          {isInCart ? (
            <Button
              className="sm:min-h-control-lg rounded-control type-body border-border/80 hover:bg-surface-secondary flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-1.5 border px-4 font-semibold transition active:scale-[0.98] sm:flex-initial sm:px-5"
              onPress={onOpenCart}
              variant="secondary"
            >
              <span>مشاهده سبد</span>
            </Button>
          ) : null}

          <Button
            aria-label={
              wished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"
            }
            aria-pressed={wished ?? false}
            className={`${base} ${
              wished
                ? "tone-danger shadow-surface hover:bg-danger/20"
                : `${idle} hover:text-danger`
            }`}
            isPending={wishPending}
            onPress={() => void toggleWishlist()}
            variant="secondary"
          >
            <HeartIcon
              className={`duration-base size-5 transition sm:size-5.5 ${
                wished ? "fill-danger text-danger scale-110" : "scale-100"
              }`}
            />
            {isInCart ? null : (
              <span className="type-label sm:hidden">علاقه‌مندی</span>
            )}
          </Button>

          <Button
            aria-label={copied ? "لینک محصول کپی شد" : "اشتراک‌گذاری محصول"}
            className={`${base} ${
              copied
                ? "tone-success shadow-surface"
                : `${idle} hover:text-foreground`
            }`}
            onPress={handleShare}
            variant="secondary"
          >
            {copied ? (
              <CheckIcon className="text-success-soft-foreground size-5 sm:size-5.5" />
            ) : (
              <ShareIcon className="size-5 sm:size-5.5" />
            )}
            {isInCart ? null : (
              <span className="type-label sm:hidden">
                {copied ? "کپی شد" : "اشتراک‌گذاری"}
              </span>
            )}
          </Button>
        </div>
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
