"use client";

import {
  Button,
  Card,
  Label,
  ListBox,
  NumberField,
  Select,
} from "@heroui/react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { announceCartUpdated } from "@/shared/lib/cart-events";
import { formatMoney, formatNumber } from "@/shared/lib/format";
import { SubmitButton } from "@/shared/ui/form-controls";
import { BagIcon, HeartIcon, MinusIcon, PlusIcon } from "@/shared/ui/icons";

import type { AwaitedProduct } from "./types";

type ProductPurchasePanelProps = {
  product: AwaitedProduct;
};

export function ProductPurchasePanel({ product }: ProductPurchasePanelProps) {
  const available = product.variants.filter(
    (variant) => variant.active && variant.stockQuantity > 0,
  );
  const [variantId, setVariantId] = useState(String(available[0]?.id ?? ""));
  const selected =
    available.find((variant) => String(variant.id) === variantId) ??
    available[0];
  const [quantity, setQuantity] = useState(1);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [wishPending, setWishPending] = useState(false);
  const [wishMessage, setWishMessage] = useState<string | null>(null);
  const [messageKind, setMessageKind] = useState<"success" | "error">(
    "success",
  );
  const [wishFailed, setWishFailed] = useState(false);
  const [wished, setWished] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void api.wishlist
      .list({})
      .then((items) => {
        if (active) setWished(items.some((item) => item.id === product.id));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [product.id]);

  const pricing = (() => {
    if (!selected) return { lineTotal: 0, unitPrice: 0 };
    const tier = [...selected.pricingTiers]
      .sort((left, right) => left.minimumQuantity - right.minimumQuantity)
      .filter((item) => item.minimumQuantity <= quantity)
      .at(-1);
    const unitPrice = tier?.unitPrice ?? selected.price;
    return { lineTotal: unitPrice * quantity, unitPrice };
  })();

  function updateQuantity(next: number) {
    if (!selected) return;
    setQuantity(Math.max(1, Math.min(selected.stockQuantity, next)));
  }

  async function addToCart() {
    if (!selected) return;
    setPending(true);
    setMessage(null);
    try {
      await api.cart.setItem({ quantity, variantId: selected.id });
      announceCartUpdated();
      setMessageKind("success");
      setMessage("محصول با تعداد انتخاب‌شده به سبد خرید اضافه شد.");
    } catch (error) {
      setMessageKind("error");
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  async function toggleWishlist() {
    setWishPending(true);
    setWishMessage(null);
    setWishFailed(false);
    try {
      const result = await api.wishlist.toggle({ productId: product.id });
      setWished(result.wished);
      setWishMessage(
        result.wished
          ? "محصول به علاقه‌مندی‌ها اضافه شد."
          : "محصول از علاقه‌مندی‌ها حذف شد.",
      );
    } catch (error) {
      setWishFailed(true);
      setWishMessage(readableApiError(error));
    } finally {
      setWishPending(false);
    }
  }

  return (
    <section aria-label="انتخاب مدل و خرید" className="min-w-0">
      {available.length > 0 && selected ? (
        <Card className="bg-surface rounded-2xl border" variant="secondary">
          <Card.Content className="grid gap-6 p-4 sm:p-6">
            <Select
              fullWidth
              onChange={(value) => {
                if (value === null) return;
                setVariantId(String(value));
                setQuantity(1);
              }}
              value={variantId}
              variant="secondary"
            >
              <Label>انتخاب مدل</Label>
              <Select.Trigger className="min-h-12">
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover className="z-70" dir="rtl">
                <ListBox>
                  {available.map((variant) => (
                    <ListBox.Item
                      key={String(variant.id)}
                      id={String(variant.id)}
                      textValue={`${variant.title} - ${formatMoney(variant.price)}`}
                    >
                      <Label className="min-w-0 wrap-anywhere">
                        {variant.title}
                      </Label>
                      <span className="text-muted text-xs">
                        {formatMoney(variant.price)}
                      </span>
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>
            <div className="flex flex-wrap items-end justify-between gap-3 border-y py-5">
              <div className="grid gap-1">
                <span className="text-muted text-xs">قیمت هر واحد</span>
                <p className="text-2xl font-black tabular-nums">
                  {formatMoney(pricing.unitPrice)}
                </p>
                {pricing.unitPrice < selected.price ? (
                  <del className="text-muted text-xs">
                    {formatMoney(selected.price)}
                  </del>
                ) : null}
              </div>
              <span className="rounded-field bg-success/10 px-3 py-2 text-xs font-bold">
                {formatNumber(selected.stockQuantity)} عدد موجود
              </span>
            </div>
            {selected.pricingTiers.length > 0 ? (
              <div className="grid gap-3">
                <h2 className="text-sm font-bold">قیمت تعدادی</h2>
                <p className="text-muted text-xs leading-6">
                  برای انتخاب تعداد، روی قیمت موردنظر بزنید.
                </p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {selected.pricingTiers.map((tier) => (
                    <li key={tier.minimumQuantity} className="min-w-0">
                      <Button
                        className="min-h-12 w-full justify-between gap-3 px-3 py-3 text-xs whitespace-normal"
                        onPress={() => updateQuantity(tier.minimumQuantity)}
                        variant="secondary"
                      >
                        <strong>
                          از {formatNumber(tier.minimumQuantity)} عدد
                        </strong>
                        <span>{formatMoney(tier.unitPrice)}</span>
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="grid gap-2">
                <label
                  className="text-muted text-xs"
                  htmlFor="product-quantity"
                >
                  تعداد
                </label>
                <NumberField
                  aria-label="تعداد"
                  className="w-40"
                  maxValue={selected.stockQuantity}
                  minValue={1}
                  onChange={(value) => updateQuantity(value)}
                  step={1}
                  value={quantity}
                  variant="secondary"
                >
                  <NumberField.Group className="rounded-field min-h-12 border p-1">
                    <NumberField.DecrementButton aria-label="کم کردن تعداد">
                      <MinusIcon className="size-4" />
                    </NumberField.DecrementButton>
                    <NumberField.Input className="min-w-0 text-center font-bold tabular-nums" />
                    <NumberField.IncrementButton aria-label="زیاد کردن تعداد">
                      <PlusIcon className="size-4" />
                    </NumberField.IncrementButton>
                  </NumberField.Group>
                </NumberField>
              </div>
              <div className="grid gap-2 pb-2 text-end">
                <span className="text-muted text-xs">مبلغ کل</span>
                <p className="text-lg font-black tabular-nums">
                  {formatMoney(pricing.lineTotal)}
                </p>
              </div>
            </div>
            <div className="grid gap-3 border-t pt-5">
              <SubmitButton
                className="w-full px-3 text-sm"
                isPending={pending}
                onPress={() => void addToCart()}
                pendingLabel="در حال افزودن…"
                type="button"
              >
                <BagIcon className="size-5 shrink-0" />
                افزودن به سبد خرید
              </SubmitButton>
              {message ? (
                <p
                  className={`rounded-field px-3 py-2 text-sm leading-7 ${messageKind === "error" ? "bg-danger/10" : "bg-success/10"}`}
                  role={messageKind === "error" ? "alert" : "status"}
                >
                  {message}
                </p>
              ) : null}
              <Button
                aria-pressed={wished ?? false}
                className="min-h-11 w-full text-sm"
                isPending={wishPending}
                onPress={() => void toggleWishlist()}
                variant="ghost"
              >
                <HeartIcon
                  className={`size-5 ${wished ? "fill-current" : ""}`}
                />
                {wished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
              </Button>
              {wishMessage ? (
                <p
                  className="rounded-field bg-surface-secondary px-3 py-2 text-sm leading-7"
                  role={wishFailed ? "alert" : "status"}
                >
                  {wishMessage}
                </p>
              ) : null}
            </div>
          </Card.Content>
        </Card>
      ) : (
        <div className="bg-surface grid justify-items-start gap-4 rounded-2xl border border-dashed p-6">
          <h2 className="text-lg font-bold">این محصول فعلاً موجود نیست</h2>
          <p className="text-muted text-sm leading-7">
            برای دیدن مدل‌های موجود به فروشگاه برگردید.
          </p>
          <Link
            className="rounded-field bg-accent text-accent-foreground inline-flex min-h-12 items-center px-5 text-sm font-bold"
            href="/shop"
          >
            مشاهده محصولات
          </Link>
        </div>
      )}
    </section>
  );
}
