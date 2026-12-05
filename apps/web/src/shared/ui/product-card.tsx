import { cn } from "@heroui/styles";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import Link from "next/link";

import { formatNumber } from "@/shared/lib/format";
import { CdnImage, type MediaLike } from "@/shared/ui/cdn-image";
import { TomanIcon } from "@/shared/ui/toman-icon";

import { cardPrice } from "./_card-price";

export type ProductCardProduct = {
  hasTierPricing: boolean;
  image: null | MediaLike;
  maximumPrice: number;
  minimumPrice: number;
  minimumTierPrice: null | number;
  slug: string;
  title: string;
};

export type ProductCardProps = {
  product: ProductCardProduct;
  titleAs?: "h2" | "h3";
};

export function ProductCard({
  product,
  titleAs: Title = "h2",
}: ProductCardProps) {
  const price = cardPrice(product);

  return (
    <Link
      className="group focus-visible:outline-accent block h-full rounded-card focus-visible:outline-2 focus-visible:outline-offset-4"
      href={`/shop/${product.slug}`}
    >
      <article className="relative border-foreground/0 bg-surface shadow-surface/5 flex h-full flex-col rounded-card border p-4 transition-[transform,box-shadow,border-color] duration-base motion-reduce:transition-none">
        <div className="bg-surface-secondary relative flex aspect-square items-center justify-center overflow-hidden rounded-card">
          {product.hasTierPricing ? (
            <span className="bg-accent text-accent-foreground absolute inset-s-2 top-2 z-10 rounded-control px-3 py-1.5 type-label">
              قیمت تعدادی
            </span>
          ) : null}

          <CdnImage
            allowRetry={false}
            alt={product.image?.alt ?? product.title}
            className="object-contain transition-transform duration-base motion-safe:group-hover:scale-105 motion-reduce:transition-none"
            fallbackType="product"
            fill
            media={product.image}
            sizes="(max-width: 639px) 80vw, (max-width: 1023px) 45vw, 22vw"
            variant="card"
          />
        </div>

        <Title className="mt-5 line-clamp-2 min-h-14 type-section-title">
          {product.title}
        </Title>

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div className="flex flex-col">
            <span className="text-muted type-caption">قیمت</span>

            <p className="relative mt-1 inline-flex items-center gap-1 type-body font-semibold">
              {price.prefix ? (
                <span className="text-muted type-caption">{price.prefix}</span>
              ) : null}
              <span>{formatNumber(price.amount)}</span>
              <span className="sr-only">تومان</span>
              <TomanIcon className="text-muted size-3.5 sm:size-4" />
            </p>
          </div>

          <span
            aria-hidden="true"
            className={cn(
              "inline-flex size-12 shrink-0 items-center justify-center rounded-control shadow-none sm:size-14",
              "bg-default text-accent group-hover:bg-accent group-hover:text-accent-foreground group-hover:shadow-raised",
              "transition-colors duration-slow",
            )}
          >
            <BagIcon className="size-5 sm:size-6" />
          </span>
        </div>
      </article>
    </Link>
  );
}
