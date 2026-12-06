import Link from "next/link";

import { formatNumber } from "@/shared/lib";
import { CdnImage, Money, SectionHeader } from "@/shared/ui";

import type { CheckoutCart } from "./_state.service";

export function CheckoutItemsReview({ cart }: { cart: CheckoutCart }) {
  return (
    <section className="rounded-surface bg-background shadow-raised border p-5 md:p-7">
      <SectionHeader
        actions={
          <Link
            className="type-label text-accent min-h-control-sm inline-flex items-center"
            href="/cart"
          >
            ویرایش سبد
          </Link>
        }
        eyebrow="مرحله ۳"
        title="مرور اقلام"
      />
      <ul className="mt-5 divide-y">
        {cart.items.map((item) => (
          <li
            key={String(item.id)}
            className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
          >
            <div className="rounded-card bg-overlay relative size-16 shrink-0 overflow-hidden">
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
