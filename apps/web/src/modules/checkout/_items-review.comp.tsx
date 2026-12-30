import Link from "next/link";

import { formatNumber } from "@/shared/lib";
import { CdnImage, Money, SectionHeader } from "@/shared/ui";

import type { CheckoutCart } from "./_state.types";

type CheckoutItemsReviewProps = {
  cart: CheckoutCart;
  /** False while a payment is on its way, and once the order is placed: its cart is gone, so there is nothing to edit. */
  isEditable: boolean;
};

export function CheckoutItemsReview({ cart, isEditable }: CheckoutItemsReviewProps) {
  return (
    <section className="rounded-surface bg-surface-secondary p-5 md:p-7">
      <SectionHeader
        actions={
          isEditable ? (
            <Link
              className="type-label text-accent min-h-control-sm inline-flex items-center"
              href="/cart"
            >
              ویرایش سبد
            </Link>
          ) : undefined
        }
        // The height of the link, so nothing below moves when it goes at the press to pay.
        className="min-h-control-sm"
        step={3}
        title="مرور اقلام"
      />
      <ul className="mt-5">
        {cart.items.map((item) => (
          <li
            key={String(item.id)}
            className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
          >
            <div className="rounded-card bg-surface relative size-16 shrink-0 overflow-hidden">
              <CdnImage
                alt={item.product.image?.alt ?? item.product.title}
                className="object-contain p-1"
                fallbackType="product"
                fill
                media={item.product.image}
                sizes="64px"
                variant="thumbnail"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="type-body truncate font-semibold">
                {item.product.title}
              </p>
              <p className="type-caption text-muted mt-1">
                {item.variant.title} · {formatNumber(item.quantity)} عدد
              </p>
            </div>
            <strong className="type-body shrink-0">
              <Money amount={item.lineTotal} />
            </strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
