"use client";

import {
  Button,
  Card,
  Label,
  ListBox,
  NumberField,
  Select,
} from "@heroui/react";
import { useClipboard } from "@reactuses/core/useClipboard";
import { useTimeout } from "@reactuses/core/useTimeout";
import { Heart as HeartIcon } from "@solar-icons/react-perf/category/like/Linear";
import { TagPrice as TagPriceIcon } from "@solar-icons/react-perf/category/money/Linear";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import {
  CheckCircle as CheckIcon,
  CloseCircle as CloseCircleIcon,
  MinusCircle as MinusIcon,
  AddCircle as PlusIcon,
  ShareCircle as ShareIcon,
  TrashBinTrash as TrashIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useCart } from "@/modules/cart";
import { api, readableApiError } from "@/shared/lib/api.client";
import { formatNumber } from "@/shared/lib/format";
import { SubmitButton } from "@/shared/ui/form-controls";
import { TomanIcon } from "@/shared/ui/toman-icon";

import type { AwaitedProduct } from "./types";

import { ProductTrustFeatures } from "./product-trust-features";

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
  const [, copyToClipboard] = useClipboard();
  const [copied, startCopiedTimer] = useTimeout(2500, { immediate: false });

  const {
    addItem,
    cart,
    openCart,
    pendingItemIds,
    removeItem,
    updateQuantity,
  } = useCart();

  const inCartItem = cart?.items.find(
    (item) => item.variant.id === selected?.id,
  );
  const inCartQuantity = inCartItem?.quantity ?? 0;
  const isInCart = inCartQuantity > 0;
  const isItemPending = selected ? pendingItemIds.has(selected.id) : false;
  const availableStock = selected?.stockQuantity ?? 0;
  const remainingStock = Math.max(0, availableStock - inCartQuantity);
  const currentQuantity = isInCart ? inCartQuantity : quantity;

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

  const sortedTiers = selected
    ? [...selected.pricingTiers].sort(
        (a, b) => a.minimumQuantity - b.minimumQuantity,
      )
    : [];

  const activeTier = sortedTiers
    .findLast((tier) => currentQuantity >= tier.minimumQuantity);

  const pricing = (() => {
    if (!selected) return { lineTotal: 0, unitPrice: 0 };
    const unitPrice = activeTier?.unitPrice ?? selected.price;
    const lineTotal =
      isInCart && inCartItem
        ? inCartItem.lineTotal
        : unitPrice * currentQuantity;

    return { lineTotal, unitPrice };
  })();

  async function handleQuantityChange(next: number) {
    if (!selected) return;
    const clamped = Math.max(1, Math.min(selected.stockQuantity, next));

    if (isInCart && inCartItem) {
      try {
        await updateQuantity(selected.id, clamped, inCartItem.id);
      } catch (error) {
        setMessageKind("error");
        setMessage(readableApiError(error));
      }
    } else {
      setQuantity(clamped);
    }
  }

  async function handleRemoveFromCart() {
    if (!selected || !inCartItem) return;
    try {
      await removeItem(inCartItem.id, selected.id);
      setQuantity(1);
      setMessageKind("success");
      setMessage("محصول از سبد خرید شما حذف شد.");
    } catch (error) {
      setMessageKind("error");
      setMessage(readableApiError(error));
    }
  }

  async function handleTierClick(minQty: number) {
    if (!selected) return;
    const targetQty = Math.min(selected.stockQuantity, minQty);

    if (isInCart && inCartItem) {
      try {
        await updateQuantity(selected.id, targetQty, inCartItem.id);
      } catch (error) {
        setMessageKind("error");
        setMessage(readableApiError(error));
      }
    } else {
      setQuantity(targetQty);
    }
  }

  async function addToCart() {
    if (!selected) return;
    setPending(true);
    setMessage(null);
    try {
      await addItem({
        variantId: selected.id,
        quantity,
        product: {
          id: product.id,
          image: product.image ?? null,
          slug: product.slug,
          title: product.title,
        },
        productTitle: product.title,
        variantTitle: selected.title,
        unitPrice: pricing.unitPrice,
      });
      setMessageKind("success");
      setMessage("محصول با موفقیت به سبد خرید افزوده شد.");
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

  async function handleShare() {
    if (typeof window === "undefined") return;
    try {
      if ("share" in navigator) {
        await navigator.share({
          title: product.title,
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

  return (
    <section aria-label="انتخاب مدل و خرید" className="flex flex-col gap-6">
      {available.length > 0 && selected ? (
        <>
          <Card
            className="bg-surface rounded-3xl border border-border/80 shadow-xs"
            variant="secondary"
          >
            <Card.Content className="grid gap-6 p-5 sm:p-7">
              {/* Variant Selector: Aligned and Related */}
              {available.length <= 6 ? (
                <div className="grid gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">
                      مدل و طرح انتخابی:
                      <span className="text-accent ms-1.5 font-black">
                        {selected.title}
                      </span>
                    </span>
                    <span className="text-muted text-[11px]">
                      {available.length.toLocaleString("fa-IR")} گزینه موجود
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {available.map((variant) => {
                      const isSelected = String(variant.id) === variantId;
                      const variantInCart = cart?.items.find(
                        (item) => item.variant.id === variant.id,
                      );
                      const variantInCartQty = variantInCart?.quantity ?? 0;

                      return (
                        <button
                          key={String(variant.id)}
                          className={`group relative flex flex-col justify-between rounded-2xl border p-3 text-start transition-all cursor-pointer ${
                            isSelected
                              ? "border-accent bg-accent/10 text-accent ring-2 ring-accent/20 shadow-xs"
                              : "border-border/70 bg-surface-secondary/40 hover:border-border text-foreground hover:bg-surface-secondary/80"
                          }`}
                          onClick={() => {
                            setVariantId(String(variant.id));
                            setQuantity(1);
                          }}
                          type="button"
                        >
                          <div className="flex items-center justify-between gap-1.5 w-full">
                            <span className="text-xs font-bold line-clamp-1">
                              {variant.title}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              {variantInCartQty > 0 ? (
                                <span className="text-[10px] font-bold text-accent bg-accent/15 px-1.5 py-0.5 rounded-full">
                                  در سبد ({formatNumber(variantInCartQty)})
                                </span>
                              ) : null}
                              {isSelected ? (
                                <span className="size-2 rounded-full bg-accent shrink-0" />
                              ) : null}
                            </div>
                          </div>
                          <div className="mt-2.5 flex items-center justify-between gap-1 text-[11px]">
                            <span className="text-muted group-hover:text-foreground inline-flex items-center gap-0.5">
                              {formatNumber(variant.price)}
                              <TomanIcon className="size-2.5 opacity-60" />
                            </span>
                            <span
                              className={`text-[10px] ${
                                variant.stockQuantity <= 3
                                  ? "text-warning-soft-foreground font-bold"
                                  : "text-muted"
                              }`}
                            >
                              {variant.stockQuantity <= 3
                                ? `${formatNumber(variant.stockQuantity)} عدد مانده!`
                                : "موجود"}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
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
                  <Select.Trigger className="min-h-12 rounded-2xl">
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover className="z-70" dir="rtl">
                    <ListBox>
                      {available.map((variant) => {
                        const variantInCart = cart?.items.find(
                          (item) => item.variant.id === variant.id,
                        );
                        const variantInCartQty = variantInCart?.quantity ?? 0;

                        return (
                          <ListBox.Item
                            key={String(variant.id)}
                            id={String(variant.id)}
                            textValue={`${variant.title} - ${formatNumber(variant.price)} تومان${
                              variantInCartQty > 0
                                ? ` (در سبد: ${variantInCartQty})`
                                : ""
                            }`}
                          >
                            <Label className="min-w-0 wrap-anywhere font-bold flex items-center justify-between gap-2">
                              <span>{variant.title}</span>
                              {variantInCartQty > 0 ? (
                                <span className="text-accent text-[11px] font-bold">
                                  ({formatNumber(variantInCartQty)} در سبد)
                                </span>
                              ) : null}
                            </Label>
                            <span className="text-muted text-xs inline-flex items-center gap-1">
                              {formatNumber(variant.price)}
                              <TomanIcon className="size-3" />
                            </span>
                            <ListBox.ItemIndicator />
                          </ListBox.Item>
                        );
                      })}
                    </ListBox>
                  </Select.Popover>
                </Select>
              )}

              {/* Price & Stock Status */}
              <div className="flex flex-wrap items-end justify-between gap-3 border-y border-border/70 py-4">
                <div className="grid gap-1">
                  <span className="text-muted text-xs">
                    {isInCart ? "قیمت واحد اعمال‌شده" : "قیمت هر واحد"}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <p className="text-2xl sm:text-3xl font-black tracking-tight text-foreground inline-flex items-center gap-1.5">
                      <span>{formatNumber(pricing.unitPrice)}</span>
                      <TomanIcon className="size-4.5 text-muted" />
                    </p>
                    {pricing.unitPrice < selected.price ? (
                      <del className="text-muted text-xs">
                        {formatNumber(selected.price)}
                      </del>
                    ) : null}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold ${
                    selected.stockQuantity <= 5
                      ? "bg-warning/15 text-warning-foreground border border-warning/30"
                      : "bg-success/15 text-success-foreground border border-success/30"
                  }`}
                >
                  <span className="size-1.5 rounded-full bg-current animate-pulse" />
                  {selected.stockQuantity <= 5
                    ? `تنها ${formatNumber(selected.stockQuantity)} عدد در انبار باقی مانده`
                    : `${formatNumber(selected.stockQuantity)} عدد موجود در انبار`}
                </span>
              </div>

              {/* Tier Pricing as Ranked List Items */}
              {sortedTiers.length > 0 ? (
                <div className="rounded-3xl border border-border/80 bg-surface-secondary/40 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <div className="bg-accent/10 text-accent grid size-7 place-items-center rounded-lg">
                        <TagPriceIcon className="size-4" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground">
                        تخفیف پلکانی خرید عمده (پله‌ای)
                      </h3>
                    </div>
                    <span className="text-muted text-[11px]">
                      با افزایش تعداد، پله تخفیف ارتقا می‌یابد
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {sortedTiers.map((tier, index) => {
                      const rank = index + 1;
                      const isCurrentlyActive =
                        activeTier?.minimumQuantity === tier.minimumQuantity;
                      const discountAmount = selected.price - tier.unitPrice;
                      const discountPercent = Math.round(
                        (discountAmount / selected.price) * 100,
                      );

                      return (
                        <div
                          key={tier.minimumQuantity}
                          className={`group relative flex items-center justify-between gap-3 rounded-2xl border p-3 transition-all cursor-pointer ${
                            isCurrentlyActive
                              ? "border-accent bg-accent/10 shadow-xs ring-1 ring-accent/30"
                              : "border-border/60 bg-surface hover:border-border hover:bg-surface-secondary/60"
                          }`}
                          onClick={() => handleTierClick(tier.minimumQuantity)}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`flex size-7 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                                isCurrentlyActive
                                  ? "bg-accent text-accent-foreground"
                                  : "bg-surface-secondary text-muted group-hover:text-foreground"
                              }`}
                            >
                              {rank.toLocaleString("fa-IR")}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-foreground">
                                  پله {rank.toLocaleString("fa-IR")}: از{" "}
                                  {formatNumber(tier.minimumQuantity)} عدد به بالا
                                </span>
                                {discountPercent > 0 ? (
                                  <span className="bg-danger/10 text-danger rounded-md px-1.5 py-0.5 text-[10px] font-bold">
                                    {discountPercent}٪ تخفیف
                                  </span>
                                ) : null}
                              </div>
                              <span className="text-muted text-[11px] block mt-0.5">
                                {isCurrentlyActive
                                  ? "تخفیف این پله برای سفارش شما فعال است"
                                  : isInCart
                                    ? `کلیک کنید تا تعداد به ${formatNumber(tier.minimumQuantity)} عدد افزایش یابد`
                                    : "برای فعال‌سازی این پله ضربه بزنید"}
                              </span>
                            </div>
                          </div>

                          <div className="text-end shrink-0">
                            <div className="inline-flex items-center gap-1 font-bold text-xs sm:text-sm text-foreground">
                              <span>{formatNumber(tier.unitPrice)}</span>
                              <TomanIcon className="size-3 text-muted" />
                            </div>
                            <span className="text-muted text-[10px] block">
                              قیمت هر عدد
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Quantity Control & Total Dock */}
              <div className="flex items-center justify-between gap-4">
                <div className="grid gap-1.5">
                  <div className="flex items-center gap-2">
                    <label
                      className="text-muted text-xs"
                      htmlFor="product-quantity"
                    >
                      تعداد سفارش
                    </label>
                    {isInCart ? (
                      <span className="text-[10px] font-bold text-accent bg-accent/15 px-2 py-0.5 rounded-full">
                        سینک با سبد خرید
                      </span>
                    ) : null}
                  </div>

                  {isInCart ? (
                    /* In-Cart Synchronized Stepper (Direct Remote Control) */
                    <div
                      className={`w-44 rounded-2xl border border-border/80 bg-surface-secondary/40 p-1 flex items-center shadow-2xs hover:border-border transition-all ${
                        isItemPending
                          ? "opacity-60 pointer-events-none"
                          : ""
                      }`}
                    >
                      <button
                        aria-label={
                          inCartQuantity === 1
                            ? "حذف از سبد خرید"
                            : "کم کردن تعداد"
                        }
                        className={`size-9 rounded-xl shadow-xs active:scale-90 transition-all flex items-center justify-center cursor-pointer ${
                          inCartQuantity === 1
                            ? "bg-danger/10 text-danger hover:bg-danger/20"
                            : "bg-surface hover:bg-surface-secondary text-foreground hover:text-accent"
                        }`}
                        onClick={() => {
                          if (inCartQuantity === 1) {
                            void handleRemoveFromCart();
                          } else {
                            void handleQuantityChange(inCartQuantity - 1);
                          }
                        }}
                        type="button"
                      >
                        {inCartQuantity === 1 ? (
                          <TrashIcon className="size-4.5" />
                        ) : (
                          <MinusIcon className="size-4" />
                        )}
                      </button>

                      <input
                        className="min-w-0 flex-1 text-center font-black text-foreground text-base bg-transparent border-0 outline-none"
                        id="product-quantity"
                        max={selected.stockQuantity}
                        min={1}
                        onChange={(e) => {
                          const val = Number.parseInt(e.target.value, 10);

                          if (!Number.isNaN(val)) {
                            void handleQuantityChange(val);
                          }
                        }}
                        type="number"
                        value={inCartQuantity}
                      />

                      <button
                        aria-label="زیاد کردن تعداد"
                        className={`size-9 rounded-xl shadow-xs active:scale-90 transition-all flex items-center justify-center cursor-pointer ${
                          inCartQuantity >= selected.stockQuantity
                            ? "bg-surface text-muted/40 cursor-not-allowed"
                            : "bg-surface hover:bg-surface-secondary text-foreground hover:text-accent"
                        }`}
                        disabled={inCartQuantity >= selected.stockQuantity}
                        onClick={() =>
                          void handleQuantityChange(inCartQuantity + 1)
                        }
                        type="button"
                      >
                        <PlusIcon className="size-4" />
                      </button>
                    </div>
                  ) : (
                    /* Initial NumberField for Adding to Cart */
                    <NumberField
                      aria-label="تعداد"
                      className="w-44"
                      maxValue={selected.stockQuantity}
                      minValue={1}
                      onChange={(value) => handleQuantityChange(value)}
                      step={1}
                      value={quantity}
                      variant="secondary"
                    >
                      <NumberField.Group className="rounded-2xl border border-border/80 bg-surface-secondary/40 p-1 flex items-center shadow-2xs hover:border-border transition-colors">
                        <NumberField.DecrementButton
                          aria-label="کم کردن تعداد"
                          className="size-9 rounded-xl bg-surface hover:bg-surface-secondary text-foreground hover:text-accent shadow-xs active:scale-90 transition-all flex items-center justify-center cursor-pointer"
                        >
                          <MinusIcon className="size-4" />
                        </NumberField.DecrementButton>
                        <NumberField.Input
                          className="min-w-0 text-center font-black text-foreground text-base bg-transparent border-0 outline-none"
                          id="product-quantity"
                        />
                        <NumberField.IncrementButton
                          aria-label="زیاد کردن تعداد"
                          className="size-9 rounded-xl bg-surface hover:bg-surface-secondary text-foreground hover:text-accent shadow-xs active:scale-90 transition-all flex items-center justify-center cursor-pointer"
                        >
                          <PlusIcon className="size-4" />
                        </NumberField.IncrementButton>
                      </NumberField.Group>
                    </NumberField>
                  )}
                </div>

                <div className="grid gap-1 text-end">
                  <span className="text-muted text-xs">
                    {isInCart ? "مبلغ در سبد خرید" : "مبلغ کل قابل پرداخت"}
                  </span>
                  <p className="text-xl sm:text-2xl font-black text-foreground inline-flex items-center justify-end gap-1.5">
                    <span>{formatNumber(pricing.lineTotal)}</span>
                    <TomanIcon className="size-4.5 text-muted" />
                  </p>
                </div>
              </div>

              {/* In-Cart Status Banner (UI/UX Pro Max) */}
              {isInCart ? (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-accent/10 border border-accent/25 px-4 py-3 text-xs sm:text-sm text-foreground transition-all">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground font-black text-xs">
                      ✓
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold truncate">
                        این مدل در سبد خرید شماست ({formatNumber(inCartQuantity)}{" "}
                        عدد)
                      </p>
                      {remainingStock > 0 ? (
                        <p className="text-muted text-[11px]">
                          امکان افزایش تا {formatNumber(remainingStock)} عدد دیگر
                          وجود دارد.
                        </p>
                      ) : (
                        <p className="text-warning-soft-foreground font-bold text-[11px]">
                          حداکثر سقف موجودی انبار در سبد قرار گرفته است.
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    className="text-xs font-black text-accent hover:underline shrink-0 cursor-pointer flex items-center gap-1"
                    onClick={openCart}
                    type="button"
                  >
                    <span>مشاهده سبد</span>
                    <span aria-hidden="true">←</span>
                  </button>
                </div>
              ) : null}

              {/* Primary Actions: Unified Command Dock */}
              <div className="grid gap-3 border-t border-border/70 pt-4">
                <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
                  {isInCart ? (
                    <>
                      {/* Direct Checkout CTA (Full-width on mobile line 1, flex-1 on desktop) */}
                      <Link
                        className="w-full sm:flex-1 min-h-12 sm:min-h-13 rounded-2xl text-sm sm:text-base font-black shadow-md shadow-accent/25 hover:shadow-lg hover:shadow-accent/35 active:scale-[0.98] transition-all bg-accent text-accent-foreground flex items-center justify-center gap-2.5 cursor-pointer"
                        href="/checkout"
                      >
                        <BagIcon className="size-5 shrink-0" />
                        <span>تکمیل خرید و تسویه حساب</span>
                      </Link>

                      {/* Secondary Actions on mobile line 2, unified inline on desktop */}
                      <div className="flex items-stretch gap-2.5 sm:contents">
                        {/* View Drawer Secondary CTA */}
                        <Button
                          className="flex-1 sm:flex-initial min-h-12 sm:min-h-13 px-4 sm:px-5 rounded-2xl text-xs sm:text-sm font-bold border border-border/80 hover:bg-surface-secondary active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          onPress={openCart}
                          variant="secondary"
                        >
                          <span>مشاهده سبد</span>
                        </Button>

                        {/* Wishlist Toggle Button */}
                        <Button
                          aria-label={
                            wished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"
                          }
                          aria-pressed={wished ?? false}
                          className={`size-12 sm:size-13 shrink-0 rounded-2xl border transition-all duration-200 cursor-pointer flex items-center justify-center active:scale-90 ${
                            wished
                              ? "bg-danger/10 border-danger/30 text-danger shadow-xs hover:bg-danger/20"
                              : "bg-surface-secondary/50 border-border/80 text-muted hover:border-border hover:bg-surface-secondary hover:text-danger"
                          }`}
                          isPending={wishPending}
                          onPress={() => void toggleWishlist()}
                          variant="secondary"
                        >
                          <HeartIcon
                            className={`size-5 sm:size-5.5 transition-all duration-300 ${
                              wished
                                ? "fill-danger text-danger scale-110"
                                : "scale-100"
                            }`}
                          />
                        </Button>

                        {/* Share Product Button */}
                        <Button
                          aria-label={
                            copied ? "لینک محصول کپی شد" : "اشتراک‌گذاری محصول"
                          }
                          className={`size-12 sm:size-13 shrink-0 rounded-2xl border transition-all duration-200 cursor-pointer flex items-center justify-center active:scale-90 ${
                            copied
                              ? "bg-success/15 border-success/30 text-success-soft-foreground shadow-xs"
                              : "bg-surface-secondary/50 border-border/80 text-muted hover:border-border hover:bg-surface-secondary hover:text-foreground"
                          }`}
                          onPress={handleShare}
                          variant="secondary"
                        >
                          {copied ? (
                            <CheckIcon className="size-5 sm:size-5.5 text-success-soft-foreground" />
                          ) : (
                            <ShareIcon className="size-5 sm:size-5.5" />
                          )}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Primary CTA: Add to Cart (Full-width on mobile line 1, flex-1 on desktop) */}
                      <SubmitButton
                        className="w-full sm:flex-1 min-h-12 sm:min-h-13 rounded-2xl text-sm sm:text-base font-black shadow-md shadow-accent/25 hover:shadow-lg hover:shadow-accent/35 active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                        isPending={pending}
                        onPress={() => void addToCart()}
                        pendingLabel="در حال افزودن به سبد…"
                        type="button"
                      >
                        <BagIcon className="size-5 shrink-0" />
                        <span>افزودن به سبد خرید</span>
                      </SubmitButton>

                      {/* Secondary Actions on mobile line 2, unified inline on desktop */}
                      <div className="flex items-stretch gap-2.5 sm:contents">
                        {/* Wishlist Toggle Button */}
                        <Button
                          aria-label={
                            wished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"
                          }
                          aria-pressed={wished ?? false}
                          className={`flex-1 sm:flex-initial sm:size-13 min-h-12 rounded-2xl border transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 active:scale-95 ${
                            wished
                              ? "bg-danger/10 border-danger/30 text-danger shadow-xs hover:bg-danger/20"
                              : "bg-surface-secondary/50 border-border/80 text-muted hover:border-border hover:bg-surface-secondary hover:text-danger"
                          }`}
                          isPending={wishPending}
                          onPress={() => void toggleWishlist()}
                          variant="secondary"
                        >
                          <HeartIcon
                            className={`size-5 sm:size-5.5 transition-all duration-300 ${
                              wished
                                ? "fill-danger text-danger scale-110"
                                : "scale-100"
                            }`}
                          />
                          <span className="sm:hidden text-xs font-bold">
                            علاقه‌مندی
                          </span>
                        </Button>

                        {/* Share Product Button */}
                        <Button
                          aria-label={
                            copied ? "لینک محصول کپی شد" : "اشتراک‌گذاری محصول"
                          }
                          className={`flex-1 sm:flex-initial sm:size-13 min-h-12 rounded-2xl border transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 active:scale-95 ${
                            copied
                              ? "bg-success/15 border-success/30 text-success-soft-foreground shadow-xs"
                              : "bg-surface-secondary/50 border-border/80 text-muted hover:border-border hover:bg-surface-secondary hover:text-foreground"
                          }`}
                          onPress={handleShare}
                          variant="secondary"
                        >
                          {copied ? (
                            <CheckIcon className="size-5 sm:size-5.5 text-success-soft-foreground" />
                          ) : (
                            <ShareIcon className="size-5 sm:size-5.5" />
                          )}
                          <span className="sm:hidden text-xs font-bold">
                            {copied ? "کپی شد" : "اشتراک‌گذاری"}
                          </span>
                        </Button>
                      </div>
                    </>
                  )}
                </div>

                {/* Status Messages with Semantic Banners */}
                {message ? (
                  <div
                    className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs sm:text-sm leading-6 transition-all ${
                      messageKind === "error"
                        ? "bg-danger/10 text-danger border border-danger/20"
                        : "bg-success/10 text-success-soft-foreground border border-success/20"
                    }`}
                    role={messageKind === "error" ? "alert" : "status"}
                  >
                    {messageKind === "error" ? (
                      <CloseCircleIcon className="size-4.5 shrink-0" />
                    ) : (
                      <CheckIcon className="size-4.5 shrink-0" />
                    )}
                    <span>{message}</span>
                  </div>
                ) : null}

                {wishMessage ? (
                  <div
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs leading-5 transition-all ${
                      wishFailed
                        ? "bg-danger/10 text-danger border border-danger/20"
                        : "bg-surface-secondary/70 text-foreground border border-border/60"
                    }`}
                    role={wishFailed ? "alert" : "status"}
                  >
                    <span className="size-1.5 rounded-full bg-accent shrink-0" />
                    <span>{wishMessage}</span>
                  </div>
                ) : null}
              </div>
            </Card.Content>
          </Card>

          {/* Trust Guarantees */}
          <ProductTrustFeatures />

          {/* Mobile Floating Bottom Bar */}
          <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-background/95 border-t border-border/80 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md shadow-2xl flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-muted text-[11px] block line-clamp-1">
                {product.title}{" "}
                {isInCart ? `(در سبد: ${formatNumber(inCartQuantity)})` : ""}
              </span>
              <div className="inline-flex items-center gap-1 font-black text-base text-foreground">
                <span>{formatNumber(pricing.lineTotal)}</span>
                <TomanIcon className="size-3.5 text-muted" />
              </div>
            </div>
            {isInCart ? (
              <div className="flex items-center gap-2">
                {/* Mobile Compact Stepper */}
                <div
                  className={`flex items-center rounded-xl border border-border/80 bg-surface p-0.5 shadow-2xs ${
                    isItemPending ? "opacity-60 pointer-events-none" : ""
                  }`}
                >
                  <button
                    aria-label={
                      inCartQuantity === 1 ? "حذف از سبد" : "کاهش تعداد"
                    }
                    className={`size-9 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                      inCartQuantity === 1
                        ? "text-danger hover:bg-danger/10"
                        : "text-foreground hover:bg-surface-secondary"
                    }`}
                    onClick={() => {
                      if (inCartQuantity === 1) {
                        void handleRemoveFromCart();
                      } else {
                        void handleQuantityChange(inCartQuantity - 1);
                      }
                    }}
                    type="button"
                  >
                    {inCartQuantity === 1 ? (
                      <TrashIcon className="size-4" />
                    ) : (
                      <MinusIcon className="size-4" />
                    )}
                  </button>

                  <span className="min-w-7 text-center font-black text-sm text-foreground">
                    {formatNumber(inCartQuantity)}
                  </span>

                  <button
                    aria-label="افزایش تعداد"
                    className={`size-9 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                      inCartQuantity >= selected.stockQuantity
                        ? "opacity-30 cursor-not-allowed text-muted"
                        : "text-foreground hover:bg-surface-secondary hover:text-accent"
                    }`}
                    disabled={inCartQuantity >= selected.stockQuantity}
                    onClick={() =>
                      void handleQuantityChange(inCartQuantity + 1)
                    }
                    type="button"
                  >
                    <PlusIcon className="size-4" />
                  </button>
                </div>

                <Link
                  className="min-h-11 px-4 rounded-xl font-black shadow-sm bg-accent text-accent-foreground inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm active:scale-95 transition-transform"
                  href="/checkout"
                >
                  <BagIcon className="size-4" />
                  <span>تسویه</span>
                </Link>
              </div>
            ) : (
              <Button
                className="min-h-11 px-5 rounded-xl font-bold shadow-sm"
                isPending={pending}
                onPress={() => void addToCart()}
                variant="primary"
              >
                <BagIcon className="size-4.5" />
                افزودن به سبد
              </Button>
            )}
          </div>
        </>
      ) : (
        <div className="bg-surface grid justify-items-start gap-4 rounded-3xl border border-dashed border-border/80 p-7">
          <h2 className="text-lg font-bold">این محصول فعلاً موجود نیست</h2>
          <p className="text-muted text-sm leading-7">
            در حال حاضر موجودی مدل‌های این محصول به پایان رسیده است. می‌توانید
            سایر محصولات فروشگاه را بررسی فرمایید.
          </p>
          <Link
            className="rounded-2xl bg-accent text-accent-foreground inline-flex min-h-12 items-center px-6 text-sm font-bold shadow-sm transition-all hover:shadow-md"
            href="/shop"
          >
            مشاهده سایر محصولات
          </Link>
        </div>
      )}
    </section>
  );
}
