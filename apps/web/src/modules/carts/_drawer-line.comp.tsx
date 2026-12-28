import { Button } from "@heroui/react";
import { TrashBinTrash } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import { formatNumber } from "@/shared/lib";
import {
  CdnImage,
  CodeText,
  Money,
  QuantityStepper,
  StatusRegion,
  TextButton,
} from "@/shared/ui";

import type { CartItemData } from "./_state.service";

import { nextTierHint } from "./_next-tier.util";

export type CartDrawerLineProps = {
  isPending: boolean;
  item: CartItemData;
  onNavigate: () => void;
  onQuantityChange: (next: number) => void;
  onRemove: () => void;
  rowError: string | null;
};

/** One cart line of the drawer: thumbnail, title, remove, line total, quantity and tier hint. */
export function CartDrawerLine({
  isPending,
  item,
  onNavigate,
  onQuantityChange,
  onRemove,
  rowError,
}: CartDrawerLineProps) {
  const hint = nextTierHint(item);

  return (
    <li
      className={`grid grid-cols-[4.5rem_1fr] items-center gap-3 py-3 transition-opacity ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <Link
        className="bg-surface-secondary rounded-card group relative block aspect-square size-18 shrink-0 overflow-hidden"
        href={`/shop/${item.product.slug}`}
        onClick={onNavigate}
      >
        <CdnImage
          alt={item.product.image?.alt ?? item.product.title}
          className="duration-base ease-standard object-cover transition-transform motion-safe:pointer-fine:group-hover:scale-105"
          fallbackType="product"
          fill
          media={item.product.image}
          sizes="72px"
          variant="thumbnail"
        />
      </Link>

      <div className="min-w-0">
        <div className="gap-inline flex items-center justify-between">
          <Link
            className="hover:text-accent min-h-control-sm type-label flex min-w-0 items-center"
            href={`/shop/${item.product.slug}`}
            onClick={onNavigate}
          >
            <span className="truncate">{item.product.title}</span>
          </Link>
          <Button
            aria-label="حذف از سبد"
            className="text-muted hover:text-danger size-control-sm min-w-control-sm grid shrink-0 cursor-pointer place-items-center transition-colors hover:bg-transparent disabled:opacity-30"
            data-base-ui-swipe-ignore
            isDisabled={isPending}
            onPress={() => onRemove()}
            type="button"
            isIconOnly
            variant="ghost"
          >
            <TrashBinTrash className="size-4" />
          </Button>
        </div>

        <p className="text-muted type-caption mt-0.5">
          {item.variant.title}
          {item.variant.sku ? (
            <>
              {" · "}
              <CodeText>{item.variant.sku}</CodeText>
            </>
          ) : null}
        </p>

        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="type-label">
            <Money amount={item.lineTotal} />
          </span>

          <div data-base-ui-swipe-ignore>
            <QuantityStepper
              isDisabled={isPending}
              label={`تعداد ${item.product.title}`}
              onChange={onQuantityChange}
              onRemove={onRemove}
              value={item.quantity}
            />
          </div>
        </div>

        {/* The same next-tier line as the cart page, so the lever reads alike in both places. */}
        {hint ? (
          <p className="bg-accent/10 type-caption rounded-soft mt-2 flex flex-wrap items-center justify-between gap-x-2 px-2.5 py-1">
            <span className="text-foreground">
              {formatNumber(hint.missingQuantity)} عدد دیگر تا{" "}
              <span className="text-accent font-semibold">
                تخفیف {formatNumber(hint.discountPercent)}٪
                {hint.isFromNormalPrice ? " از قیمت اصلی" : ""}
              </span>
            </span>
            <TextButton
              className="text-accent min-h-control-sm inline-flex cursor-pointer items-center font-semibold"
              data-base-ui-swipe-ignore
              isDisabled={isPending}
              onPress={() => onQuantityChange(hint.targetQuantity)}
              type="button"
            >
              رساندن به {formatNumber(hint.targetQuantity)}
            </TextButton>
          </p>
        ) : null}

        <StatusRegion
          className={rowError ? "mt-2" : undefined}
          message={rowError ? { text: rowError, tone: "danger" } : null}
        />
      </div>
    </li>
  );
}
