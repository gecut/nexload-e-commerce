import Image from "next/image";
import Link from "next/link";

import { formatMoney } from "@/shared/lib/format";
import { BagIcon } from "@/shared/ui/icons";

export type ProductCardProduct = {
  hasTierPricing: boolean;
  image: null | { alt: string; url: string };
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
  const price = product.minimumTierPrice ?? product.minimumPrice;

  return (
    <Link
      className="group focus-visible:outline-accent block h-full rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4"
      href={`/shop/${product.slug}`}
    >
      <article className="border-foreground/0 bg-surface shadow-surface/5 flex h-full flex-col rounded-3xl border p-4 transition-[transform,box-shadow,border-color] duration-300 motion-reduce:transition-none sm:p-6">
        <div className="bg-surface-secondary relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl p-6">
          {product.hasTierPricing ? (
            <span className="bg-accent text-accent-foreground absolute inset-s-4 top-3 z-10 rounded-full px-3 py-1.5 text-[11px] font-black">
              قیمت تعدادی
            </span>
          ) : null}

          {product.image ? (
            <Image
              alt={product.image.alt}
              className="object-contain transition-transform duration-300 motion-safe:group-hover:scale-105 motion-reduce:transition-none"
              fill
              sizes="(max-width: 639px) 80vw, (max-width: 1023px) 45vw, 22vw"
              src={product.image.url}
              unoptimized
            />
          ) : (
            <div className="text-muted grid place-items-center gap-2 text-center">
              <BagIcon className="size-10" />
              <span className="text-xs font-bold">بدون تصویر</span>
            </div>
          )}
        </div>

        <Title className="mt-5 line-clamp-2 min-h-14 text-base leading-7 font-black sm:text-lg">
          {product.title}
        </Title>

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <span className="text-muted text-[11px]">
              {product.minimumTierPrice !== null
                ? "کمترین قیمت هر واحد"
                : "شروع قیمت"}
            </span>
            <p className="mt-1 text-sm font-black sm:text-base">
              {formatMoney(price)}
            </p>
          </div>

          <span
            aria-hidden="true"
            className="bg-accent text-accent-foreground inline-flex size-12 shrink-0 items-center justify-center rounded-full shadow-sm sm:size-14"
          >
            <BagIcon className="size-5 sm:size-6" />
          </span>
        </div>
      </article>
    </Link>
  );
}
