"use client";

import { Button, cn, Radio, RadioGroup } from "@heroui/react";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";

import type { LegalLink } from "@/modules/content/client";

import { api, readableApiError } from "@/shared/lib/api.client";
import { formatNumber } from "@/shared/lib/format";
import { CdnImage } from "@/shared/ui/cdn-image";
import { EmptyState } from "@/shared/ui/empty-state";
import { FormField, FormInput, SubmitButton } from "@/shared/ui/form-controls";
import { LinkButton } from "@/shared/ui/link-button";
import { Money } from "@/shared/ui/money";
import { SectionHeader } from "@/shared/ui/section-header";
import { StatusMessage } from "@/shared/ui/status-message";

import {
  type CheckoutAddress,
  type CheckoutCart,
  type CheckoutPreview,
  type CheckoutState,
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

  async function updatePreview(
    nextAddressId: string,
    nextShippingId: string,
    nextDiscountCode = appliedDiscountCode,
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
      let nextPreview = await api.checkout.preview({
        addressId: selectedAddress.id,
        ...(nextDiscountCode ? { discountCode: nextDiscountCode } : {}),
        ...(knownShipping ? { shippingMethodId: knownShipping.id } : {}),
      });
      let resolvedShippingId = nextShippingId;
      const selectedShipping =
        nextPreview.availableShippingMethods.find(
          (item) => String(item.id) === nextShippingId,
        ) ?? nextPreview.availableShippingMethods[0];

      if (selectedShipping && String(selectedShipping.id) !== nextShippingId) {
        resolvedShippingId = String(selectedShipping.id);
        nextPreview = await api.checkout.preview({
          addressId: selectedAddress.id,
          ...(nextDiscountCode ? { discountCode: nextDiscountCode } : {}),
          shippingMethodId: selectedShipping.id,
        });
      }
      if (requestId !== previewRequest.current) return null;
      setPreview(nextPreview);
      setShippingMethodId(resolvedShippingId);

      return nextPreview;
    } catch (error) {
      if (requestId === previewRequest.current)
        setMessage(readableApiError(error));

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
    const nextPreview = await updatePreview(addressId, shippingMethodId, code);

    if (!nextPreview) return;
    if (code && nextPreview.discountResult.status !== "applied") {
      await updatePreview(addressId, shippingMethodId, appliedDiscountCode);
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
  if (addresses.length === 0)
    return (
      <CheckoutNotice
        actionHref="/profile/addresses"
        actionLabel="افزودن نشانی"
        message="برای محاسبه ارسال و ثبت سفارش، ابتدا یک نشانی به حساب خود اضافه کنید."
        title="نشانی تحویل ثبت نشده است"
      />
    );
  if (!preview)
    return (
      <CheckoutNotice
        actionLabel="تلاش دوباره"
        message={message}
        onAction={() => void load()}
        title="پیش‌نمایش سفارش آماده نشد"
      />
    );
  if (preview.availableShippingMethods.length === 0)
    return (
      <CheckoutNotice
        actionHref="/contact"
        actionLabel="تماس با پشتیبانی"
        message="در حال حاضر امکان ثبت سفارش نیست. لطفاً بعداً دوباره تلاش کنید."
        title="روش ارسال فعالی وجود ندارد"
      />
    );

  return (
    <div className="gap-block grid items-start lg:grid-cols-[1.25fr_.75fr]">
      <div className="grid gap-6">
        <section className="rounded-surface bg-background shadow-raised border p-5 md:p-7">
          <SectionHeader
            actions={
              <Link
                className="type-label text-accent"
                href="/profile/addresses"
              >
                مدیریت نشانی‌ها
              </Link>
            }
            eyebrow="مرحله ۱"
            title="نشانی تحویل"
          />
          <RadioGroup
            aria-label="نشانی تحویل"
            className="mt-5 grid gap-3 sm:grid-cols-2"
            name="address"
            onChange={(nextId) => {
              setAddressId(nextId);
              resetCheckoutIntent();
              void updatePreview(nextId, shippingMethodId);
            }}
            value={addressId}
          >
            {addresses.map((address) => (
              <Radio
                key={String(address.id)}
                className={({ isSelected }) =>
                  cn(
                    "rounded-card relative m-0 block cursor-pointer border p-4 transition outline-none",
                    "data-[focus-visible=true]:outline-accent data-[focus-visible=true]:outline-2 data-[focus-visible=true]:outline-offset-2",
                    isSelected
                      ? "border-accent bg-accent/5"
                      : "data-[hovered=true]:border-accent/30",
                  )
                }
                value={String(address.id)}
              >
                {({ isSelected }) => (
                  <>
                    <span className="flex items-center justify-between gap-3">
                      <strong>{address.label || address.receiverName}</strong>
                      {isSelected ? (
                        <CheckIcon className="text-accent size-5" />
                      ) : null}
                    </span>
                    <span className="type-caption text-muted mt-2 block">
                      {address.province}، {address.city}، {address.fullAddress}
                    </span>
                  </>
                )}
              </Radio>
            ))}
          </RadioGroup>
        </section>

        <section className="rounded-surface bg-background shadow-raised border p-5 md:p-7">
          <SectionHeader eyebrow="مرحله ۲" title="روش ارسال" />
          <RadioGroup
            aria-label="روش ارسال"
            className="mt-5 grid gap-3"
            name="shipping"
            onChange={(nextId) => {
              setShippingMethodId(nextId);
              resetCheckoutIntent();
              void updatePreview(addressId, nextId);
            }}
            value={shippingMethodId}
          >
            {preview.availableShippingMethods.map((method) => (
              <Radio
                key={String(method.id)}
                className={({ isSelected }) =>
                  cn(
                    "rounded-card relative m-0 flex cursor-pointer items-center justify-between gap-5 border p-4 transition outline-none",
                    "data-[focus-visible=true]:outline-accent data-[focus-visible=true]:outline-2 data-[focus-visible=true]:outline-offset-2",
                    isSelected
                      ? "border-accent bg-accent/5"
                      : "data-[hovered=true]:border-accent/30",
                  )
                }
                value={String(method.id)}
              >
                <span>
                  <strong className="block">{method.title}</strong>
                  <span className="type-caption text-muted mt-1 block">
                    {method.deliveryEstimate}
                  </span>
                </span>
                <span className="type-body text-accent shrink-0 font-semibold">
                  {method.price === 0 ? (
                    "رایگان"
                  ) : (
                    <Money amount={method.price} />
                  )}
                </span>
              </Radio>
            ))}
          </RadioGroup>
        </section>

        <section className="rounded-surface bg-background shadow-raised border p-5 md:p-7">
          <SectionHeader
            actions={
              <Link className="type-label text-accent" href="/cart">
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
              {preview.shippingAmount === 0 ? (
                "رایگان"
              ) : (
                <Money amount={preview.shippingAmount} />
              )}
            </dd>
          </div>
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
          isDisabled={previewPending}
          isPending={pending}
          onPress={() => void pay()}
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
      و <ConsentLink href={privacyHref}>حریم خصوصی</ConsentLink> کلاهت‌باکس را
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
