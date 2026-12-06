"use client";

import { Button } from "@heroui/react";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { match, P } from "ts-pattern";

import type { LegalLink } from "@/modules/content/client";

import { BRAND_NAME } from "@/shared/config/labels";
import { api, readableApiError } from "@/shared/lib/api.client";
import { formatNumber } from "@/shared/lib/format";
import { singleFlight } from "@/shared/lib/single-flight";
import { CdnImage } from "@/shared/ui/cdn-image";
import { EmptyState } from "@/shared/ui/empty-state";
import { FormField, FormInput, SubmitButton } from "@/shared/ui/form-controls";
import { LinkButton } from "@/shared/ui/link-button";
import { Money } from "@/shared/ui/money";
import { SectionHeader } from "@/shared/ui/section-header";
import { ShippingAmount } from "@/shared/ui/shipping-amount";
import { StatusMessage } from "@/shared/ui/status-message";
import { TaxLine } from "@/shared/ui/tax-line";

import { CheckoutAddressOptions } from "./_checkout-address-options";
import { previewFailure } from "./_checkout-preview-failure";
import { CheckoutShippingOptions } from "./_checkout-shipping-options";
import {
  type CheckoutAddress,
  type CheckoutCart,
  type CheckoutPreview,
  type CheckoutState,
  checkoutStateFrom,
  resolveCheckoutState,
} from "./_checkout-state";
import { legalConsentLinks } from "./_legal-consent";

export function CheckoutPanel({
  initial,
  legalLinks,
}: {
  initial: CheckoutState;
  legalLinks: ReadonlyArray<LegalLink>;
}) {
  const [addresses, setAddresses] = useState<CheckoutAddress[]>(
    initial.addresses,
  );
  const [cart, setCart] = useState<CheckoutCart>(initial.cart);
  const [preview, setPreview] = useState<CheckoutPreview | null>(
    initial.preview,
  );
  const [loadFailure, setLoadFailure] = useState(initial.previewFailure);
  const [addressId, setAddressId] = useState(initial.addressId);
  const [shippingMethodId, setShippingMethodId] = useState(
    initial.shippingMethodId,
  );
  const [discountInput, setDiscountInput] = useState("");
  const [appliedDiscountCode, setAppliedDiscountCode] = useState<
    string | undefined
  >();
  const [loading, setLoading] = useState(false);
  const [previewPending, setPreviewPending] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [discountError, setDiscountError] = useState<string | undefined>();
  const [discountNotice, setDiscountNotice] = useState<string | null>(null);
  const orderKey = useRef<string | null>(null);
  const paymentKey = useRef<string | null>(null);
  const placedOrderId = useRef<string | number | null>(null);
  const previewRequest = useRef(0);

  const resetCheckoutIntent = useCallback(() => {
    orderKey.current = null;
    paymentKey.current = null;
    placedOrderId.current = null;
  }, []);

  const applyCheckoutState = useCallback((state: CheckoutState) => {
    setAddressId(state.addressId);
    setAddresses(state.addresses);
    setCart(state.cart);
    setPreview(state.preview);
    setLoadFailure(state.previewFailure);
    setShippingMethodId(state.shippingMethodId);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      applyCheckoutState(await resolveCheckoutState(api));
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setLoading(false);
    }
  }, [applyCheckoutState]);

  /**
   * One preview call for the new selection. The server falls back to its first method when the
   * requested one does not serve the address, and the panel takes its selection from the answer.
   * With `requireAppliedDiscount`, a preview whose code was not applied is returned but not shown.
   */
  async function updatePreview(
    nextAddressId: string,
    nextShippingId: string,
    nextDiscountCode = appliedDiscountCode,
    { requireAppliedDiscount = false } = {},
  ): Promise<CheckoutPreview | null> {
    const selectedAddress = addresses.find(
      (item) => String(item.id) === nextAddressId,
    );

    if (!selectedAddress) return null;
    const requestId = ++previewRequest.current;
    setPreviewPending(true);
    setMessage(null);
    try {
      const knownShipping = preview?.availableShippingMethods.find(
        (item) => String(item.id) === nextShippingId,
      );
      const nextPreview = await api.checkout.preview({
        addressId: selectedAddress.id,
        ...(nextDiscountCode ? { discountCode: nextDiscountCode } : {}),
        ...(knownShipping ? { shippingMethodId: knownShipping.id } : {}),
      });

      if (requestId !== previewRequest.current) return null;
      if (
        requireAppliedDiscount &&
        nextPreview.discountResult.status !== "applied"
      )
        return nextPreview;
      applyCheckoutState(checkoutStateFrom(cart, nextPreview));

      return nextPreview;
    } catch (error) {
      if (requestId === previewRequest.current) {
        // A new code the preview rejects keeps the last valid preview and marks only the field.
        const failure = previewFailure(error, {
          isNewDiscountCode: requireAppliedDiscount && Boolean(nextDiscountCode),
        });
        match(failure.target)
          .with("discount", () => setDiscountError(failure.text))
          .with("page", () => setMessage(failure.text))
          .exhaustive();
      }

      return null;
    } finally {
      if (requestId === previewRequest.current) setPreviewPending(false);
    }
  }

  async function applyDiscount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDiscountError(undefined);
    setDiscountNotice(null);
    const normalizedInput = discountInput.trim();
    const removingAppliedCode = Boolean(
      appliedDiscountCode && normalizedInput === appliedDiscountCode,
    );
    const code = removingAppliedCode ? undefined : normalizedInput || undefined;
    const nextPreview = await updatePreview(addressId, shippingMethodId, code, {
      requireAppliedDiscount: Boolean(code),
    });

    if (!nextPreview) return;
    if (code && nextPreview.discountResult.status !== "applied") {
      setDiscountError("این کد برای سبد فعلی قابل استفاده نیست.");

      return;
    }
    resetCheckoutIntent();
    setAppliedDiscountCode(code);
    setDiscountInput(code ?? "");
    setDiscountNotice(code ? "کد تخفیف اعمال شد." : "کد تخفیف حذف شد.");
  }

  async function pay() {
    const selectedAddress = addresses.find(
      (item) => String(item.id) === addressId,
    );
    const selectedShipping = preview?.availableShippingMethods.find(
      (item) => String(item.id) === shippingMethodId,
    );

    if (!selectedAddress || !selectedShipping) {
      setMessage("نشانی و روش ارسال را انتخاب کنید.");

      return;
    }
    setPending(true);
    setMessage(null);
    try {
      orderKey.current ??= crypto.randomUUID();
      paymentKey.current ??= crypto.randomUUID();
      if (placedOrderId.current === null) {
        const order = await api.checkout.placeOrder({
          addressId: selectedAddress.id,
          ...(appliedDiscountCode ? { discountCode: appliedDiscountCode } : {}),
          idempotencyKey: orderKey.current,
          shippingMethodId: selectedShipping.id,
        });
        placedOrderId.current = order.id;
      }
      const attempt = await api.payments.createAttempt({
        idempotencyKey: paymentKey.current,
        orderId: placedOrderId.current,
      });
      window.location.assign(attempt.redirectUrl);
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  // One single-flight wrapper per mounted panel, created on the first press: a double
  // press shares one placeOrder and one createAttempt call. payRef points at the latest pay.
  const payRef = useRef(pay);
  useEffect(() => {
    payRef.current = pay;
  });
  const payFlight = useRef<(() => Promise<void>) | null>(null);
  const payOnce = () => {
    payFlight.current ??= singleFlight(() => payRef.current());

    return payFlight.current();
  };

  if (loading)
    return (
      <div className="rounded-surface bg-overlay h-96 motion-safe:animate-pulse" />
    );
  if (cart.items.length === 0)
    return (
      <CheckoutNotice
        actionHref="/shop"
        actionLabel="رفتن به فروشگاه"
        message="پیش از تسویه، محصول موردنظر را به سبد اضافه کنید."
        title="سبد خرید شما خالی است"
      />
    );
  // A failed preview carries no addresses, so it is explained before the missing-address notice.
  if (!preview)
    return match(loadFailure)
      .with({ kind: "conflict" }, (failure) => (
        <CheckoutNotice
          actionHref="/cart"
          actionLabel="بازگشت به سبد خرید"
          message={failure.message}
          title="پیش‌نمایش سفارش آماده نشد"
        />
      ))
      .with(P.union(null, { kind: "failed" }), (failure) => (
        <CheckoutNotice
          actionLabel="تلاش دوباره"
          message={message ?? failure?.message ?? null}
          onAction={() => void load()}
          title="پیش‌نمایش سفارش آماده نشد"
        />
      ))
      .exhaustive();
  if (addresses.length === 0)
    return (
      <CheckoutNotice
        actionHref="/profile/addresses"
        actionLabel="افزودن نشانی"
        message="برای محاسبه ارسال و ثبت سفارش، ابتدا یک نشانی به حساب خود اضافه کنید."
        title="نشانی تحویل ثبت نشده است"
      />
    );
  // Zero methods for the chosen address leave this undefined: the shipping section shows why, and
  // the pay button stays disabled until another address brings a method.
  const selectedShippingMethod = preview.availableShippingMethods.find(
    (item) => String(item.id) === shippingMethodId,
  );

  return (
    <div className="gap-block grid items-start lg:grid-cols-[1.25fr_.75fr]">
      {/* min-w-0 and grid-cols-1 keep a long truncated item title from widening */}
      {/* the column; otherwise the two tracks stop filling the row. */}
      <div className="grid min-w-0 grid-cols-1 gap-6">
        <section className="rounded-surface bg-background shadow-raised border p-5 md:p-7">
          <SectionHeader
            actions={
              <Link
                className="type-label text-accent min-h-control-sm inline-flex items-center"
                href="/profile/addresses"
              >
                مدیریت نشانی‌ها
              </Link>
            }
            eyebrow="مرحله ۱"
            title="نشانی تحویل"
          />
          <CheckoutAddressOptions
            addresses={addresses}
            onChange={(nextId) => {
              setAddressId(nextId);
              resetCheckoutIntent();
              void updatePreview(nextId, shippingMethodId);
            }}
            value={addressId}
          />
        </section>

        <section className="rounded-surface bg-background shadow-raised border p-5 md:p-7">
          <SectionHeader eyebrow="مرحله ۲" title="روش ارسال" />
          <CheckoutShippingOptions
            methods={preview.availableShippingMethods}
            onChange={(nextId) => {
              setShippingMethodId(nextId);
              resetCheckoutIntent();
              void updatePreview(addressId, nextId);
            }}
            value={shippingMethodId}
          />
        </section>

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
      </div>

      <aside className="rounded-surface bg-surface text-surface-foreground shadow-raised p-5 md:p-7 lg:sticky lg:top-28">
        <SectionHeader title="خلاصه پرداخت" />
        <dl
          aria-busy={previewPending}
          className={`type-body mt-6 grid gap-3 transition-opacity ${previewPending ? "opacity-45" : ""}`}
        >
          <div className="flex justify-between">
            <dt className="text-muted">جمع کالاها</dt>
            <dd className="font-semibold">
              <Money amount={preview.subtotal} />
            </dd>
          </div>
          {preview.discountAmount > 0 ? (
            <div className="text-success-soft-foreground flex justify-between">
              <dt>تخفیف</dt>
              <dd className="font-semibold">
                − <Money amount={preview.discountAmount} />
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt className="text-muted">هزینه ارسال</dt>
            <dd className="font-semibold">
              <ShippingAmount
                amount={preview.shippingAmount}
                paymentMode={selectedShippingMethod?.paymentMode ?? null}
              />
            </dd>
          </div>
          <TaxLine
            taxAmount={preview.taxAmount}
            taxIncludedInPrices={preview.taxIncludedInPrices}
          />
          <div className="border-border type-body mt-2 flex justify-between border-t pt-4">
            <dt className="font-semibold">مبلغ قابل پرداخت</dt>
            <dd className="font-semibold">
              <Money amount={preview.finalAmount} />
            </dd>
          </div>
        </dl>
        <form
          className="mt-6 grid gap-2"
          onSubmit={(event) => void applyDiscount(event)}
        >
          <FormField
            error={discountError}
            label="کد تخفیف"
            onChange={(value) => {
              setDiscountInput(value);
              setDiscountError(undefined);
            }}
            value={discountInput}
          >
            <div className="flex gap-2">
              <FormInput className="min-w-0 flex-1" />
              <Button
                className="shrink-0 font-semibold"
                isDisabled={previewPending}
                type="submit"
                variant="secondary"
              >
                {appliedDiscountCode
                  ? discountInput.trim() === appliedDiscountCode
                    ? "حذف"
                    : "تغییر"
                  : "اعمال"}
              </Button>
            </div>
          </FormField>
        </form>
        {discountNotice ? (
          <StatusMessage className="mt-4" tone="success">
            {discountNotice}
          </StatusMessage>
        ) : null}
        {message ? (
          <StatusMessage className="mt-4" tone="danger">
            {message}
          </StatusMessage>
        ) : null}
        <LegalConsent legalLinks={legalLinks} />
        <SubmitButton
          className="mt-6 w-full"
          isDisabled={previewPending || !selectedShippingMethod}
          isPending={pending}
          onPress={() => void payOnce()}
          pendingLabel="در حال انتقال به درگاه…"
          type="button"
        >
          پرداخت <Money amount={preview.finalAmount} />
        </SubmitButton>
        <p className="type-caption text-muted mt-3 text-center">
          موجودی، قیمت و شرایط تخفیف هنگام ثبت سفارش دوباره بررسی می‌شود.
        </p>
      </aside>
    </div>
  );
}

function LegalConsent({
  legalLinks,
}: {
  legalLinks: ReadonlyArray<LegalLink>;
}) {
  const { privacyHref, termsHref } = legalConsentLinks(legalLinks);

  return (
    <p className="type-caption text-muted mt-6">
      با ثبت سفارش، <ConsentLink href={termsHref}>قوانین و مقررات</ConsentLink>{" "}
      و <ConsentLink href={privacyHref}>حریم خصوصی</ConsentLink> {BRAND_NAME} را
      می‌پذیرم.
    </p>
  );
}

function ConsentLink({
  children,
  href,
}: {
  children: string;
  href: string | null;
}) {
  if (href === null) return children;

  return (
    <Link
      className="text-accent font-semibold underline-offset-4 hover:underline"
      href={href}
      target="_blank"
    >
      {children}
    </Link>
  );
}

function CheckoutNotice({
  actionHref,
  actionLabel,
  message,
  onAction,
  title,
}: {
  actionHref?: string;
  actionLabel: string;
  message: string | null;
  onAction?: () => void;
  title: string;
}) {
  return (
    <EmptyState
      action={
        actionHref ? (
          <LinkButton href={actionHref} size="lg">
            {actionLabel}
          </LinkButton>
        ) : (
          <Button onPress={onAction} size="lg" variant="primary">
            {actionLabel}
          </Button>
        )
      }
      className="bg-background min-h-112"
      description={message}
      icon={<BagIcon className="size-7" />}
      title={title}
    />
  );
}
