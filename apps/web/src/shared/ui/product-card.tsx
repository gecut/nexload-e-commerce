import Image from "next/image";
import Link from "next/link";

import { formatMoney } from "@/shared/lib/format";
import { BagIcon } from "@/shared/ui/icons";

export type ProductCardProduct = {
  hasTierPricing: boolean
  image: null | { alt: string; url: string }
  minimumPrice: number
  minimumTierPrice: null | number
  slug: string
  title: string
};

export type ProductCardProps = {
  product: ProductCardProduct
  titleAs?: "h2" | "h3"
};

export function ProductCard({ product, titleAs: Title = "h2" }: ProductCardProps) {
  const price = product.minimumTierPrice ?? product.minimumPrice;

  return (
    <Link
      className="group block h-full rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      href={`/shop/${product.slug}`}
    >
      <article className="flex h-full flex-col rounded-3xl border border-foreground/8 bg-surface p-4 shadow-surface transition-[transform,box-shadow,border-color] duration-300 motion-reduce:transition-none motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:border-accent/25 motion-safe:group-hover:shadow-[0_20px_50px_rgb(20_28_105_/_0.1)] sm:p-5">
        <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-surface-secondary p-6">
          {product.hasTierPricing ? (
            <span className="absolute start-3 top-3 z-10 rounded-full bg-accent px-3 py-1.5 text-[11px] font-black text-accent-foreground">
              قیمت تعدادی
            </span>
          ) : null}
          {product.image ? (
            <Image
              alt={product.image.alt}
              className="object-contain p-5 transition-transform duration-300 motion-reduce:transition-none motion-safe:group-hover:scale-105"
              fill
              sizes="(max-width: 639px) 80vw, (max-width: 1023px) 45vw, 22vw"
              src={product.image.url}
            />
          ) : (
            <div className="grid place-items-center gap-2 text-center text-muted">
              <BagIcon className="size-10" />
              <span className="text-xs font-bold">بدون تصویر</span>
            </div>
          )}
        </div>

        <Title className="mt-5 line-clamp-2 min-h-14 text-base font-black leading-7 sm:text-lg">
          {product.title}
        </Title>

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <span className="text-[11px] text-muted">
              {product.minimumTierPrice !== null ? "کمترین قیمت هر واحد" : "شروع قیمت"}
            </span>
            <p className="mt-1 text-sm font-black sm:text-base">{formatMoney(price)}</p>
          </div>
          <span aria-hidden="true" className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-[0_8px_22px_rgb(55_72_245_/_0.2)] sm:size-14">
            <BagIcon className="size-5 sm:size-6" />
          </span>
        </div>
      </article>
    </Link>
  );
}
