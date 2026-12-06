import { Button } from "@heroui/react";
import { TrashBinTrash as TrashIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import { formatNumber } from "@/shared/lib";
import { CdnImage, CodeText, Money, QuantityStepper, StatusRegion } from "@/shared/ui";

import type { CartItemData } from "./_state.service";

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
  return (
    <li
      className={`grid grid-cols-[4.5rem_1fr] items-center gap-3 py-3 transition-opacity ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <Link
        className="bg-overlay/60 border-border/40 relative aspect-square size-18 shrink-0 overflow-hidden rounded-control border block group"
        href={`/shop/${item.product.slug}`}
        onClick={onNavigate}
      >
        <CdnImage
          alt={item.product.image?.alt ?? item.product.title}
          className="object-contain p-1.5 transition-transform duration-base motion-safe:group-hover:scale-105"
          fallbackType="product"
          fill
          media={item.product.image}
          sizes="72px"
          variant="thumbnail"
        />
      </Link>

      <div className="min-w-0">
        <div className="flex items-center justify-between gap-inline">
          <Link
            className="hover:text-accent min-h-control-sm flex min-w-0 items-center type-label"
            href={`/shop/${item.product.slug}`}
            onClick={onNavigate}
          >
            <span className="truncate">{item.product.title}</span>
          </Link>
          <Button
            aria-label="حذف از سبد"
            className="text-muted hover:text-danger grid size-control-sm min-w-control-sm shrink-0 place-items-center transition-colors hover:bg-transparent disabled:opacity-30 cursor-pointer"
            data-base-ui-swipe-ignore
            isDisabled={isPending}
            onPress={() => onRemove()}
            type="button"
            isIconOnly
            variant="ghost"
          >
            <TrashIcon className="size-4" />
          </Button>
        </div>

        <p className="text-muted mt-0.5 type-caption">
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

        {item.nextTier ? (
          <p className="text-accent mt-1 type-label">
            با خرید {formatNumber(item.nextTier.minimumQuantity)}{" "}
            عدد، تخفیف پلکانی فعال می‌شود.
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
