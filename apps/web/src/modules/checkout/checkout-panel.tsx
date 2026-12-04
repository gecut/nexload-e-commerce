"use client";

import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import type { LegalLink } from "@/modules/content/client";

import { api, readableApiError } from "@/shared/lib/api.client";
import { formatMoney, formatNumber } from "@/shared/lib/format";
import { CdnImage } from "@/shared/ui/cdn-image";
import { SubmitButton } from "@/shared/ui/form-controls";

import { legalConsentLinks } from "./_legal-consent";

type Address = Awaited<ReturnType<typeof api.customers.listAddresses>>[number];
type Cart = Awaited<ReturnType<typeof api.cart.get>>;
type Preview = Awaited<ReturnType<typeof api.checkout.preview>>;
type CheckoutState = {
  addressId: string
  addresses: Address[]
  cart: Cart
  preview: Preview | null
  shippingMethodId: string
};

async function fetchCheckoutState(): Promise<CheckoutState> {
  const [cart, addresses] = await Promise.all([
    api.cart.get({}),
    api.customers.listAddresses({}),
  ]);
  const selectedAddress = addresses.find((item) => item.isDefault) ?? addresses[0];

  if (!selectedAddress || cart.items.length === 0) {
    return { addressId: "", addresses, cart, preview: null, shippingMethodId: "", };
  }

  const initial = await api.checkout.preview({ addressId: selectedAddress.id });
  const initialShipping = initial.availableShippingMethods[0];
  const preview = initialShipping
    ? await api.checkout.preview({
      addressId: selectedAddress.id,
      shippingMethodId: initialShipping.id,
    })
    : initial;

  return {
    addressId: String(selectedAddress.id),
    addresses,
    cart,
    preview,
    shippingMethodId: String(initialShipping?.id ?? ""),
  };
}

export function CheckoutPanel({ legalLinks }: { legalLinks: ReadonlyArray<LegalLink> }) {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [cart, setCart] = useState<Cart | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [addressId, setAddressId] = useState("");
  const [shippingMethodId, setShippingMethodId] = useState("");
  const [discountInput, setDiscountInput] = useState("");
  const [appliedDiscountCode, setAppliedDiscountCode] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [previewPending, setPreviewPending] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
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
      applyCheckoutState(await fetchCheckoutState());
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setLoading(false);
    }
  }, [applyCheckoutState]);

  useEffect(() => {
    let active = true;
    void fetchCheckoutState().then((state) => {
      if (active) applyCheckoutState(state);
    }).catch((error) => {
      if (active) setMessage(readableApiError(error));
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => { active = false; };
  }, [applyCheckoutState]);

  async function updatePreview(
    nextAddressId: string,
    nextShippingId: string,
    nextDiscountCode = appliedDiscountCode,
  ): Promise<Preview | null> {
    const selectedAddress = addresses.find((item) => String(item.id) === nextAddressId);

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
        ...(nextDiscountCode ? { discountCode: nextDiscountCode, } : {}),
        ...(knownShipping ? { shippingMethodId: knownShipping.id, } : {}),
      });
      let resolvedShippingId = nextShippingId;
      const selectedShipping = nextPreview.availableShippingMethods.find(
        (item) => String(item.id) === nextShippingId,
      ) ?? nextPreview.availableShippingMethods[0];

      if (selectedShipping && String(selectedShipping.id) !== nextShippingId) {
        resolvedShippingId = String(selectedShipping.id);
        nextPreview = await api.checkout.preview({
          addressId: selectedAddress.id,
          ...(nextDiscountCode ? { discountCode: nextDiscountCode, } : {}),
          shippingMethodId: selectedShipping.id,
        });
      }
      if (requestId !== previewRequest.current) return null;
      setPreview(nextPreview);
      setShippingMethodId(resolvedShippingId);

      return nextPreview;
    } catch (error) {
      if (requestId === previewRequest.current) setMessage(readableApiError(error));

      return null;
    } finally {
      if (requestId === previewRequest.current) setPreviewPending(false);
    }
  }

  async function applyDiscount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedInput = discountInput.trim();
    const removingAppliedCode = Boolean(
      appliedDiscountCode && normalizedInput === appliedDiscountCode
    );
    const code = removingAppliedCode ? undefined : normalizedInput || undefined;
    const nextPreview = await updatePreview(addressId, shippingMethodId, code);

    if (!nextPreview) return;
    if (code && nextPreview.discountResult.status !== "applied") {
      await updatePreview(addressId, shippingMethodId, appliedDiscountCode);
      setMessage("این کد برای سبد فعلی قابل استفاده نیست.");

      return;
    }
    resetCheckoutIntent();
    setAppliedDiscountCode(code);
    setDiscountInput(code ?? "");
    setMessage(code ? "کد تخفیف اعمال شد." : "کد تخفیف حذف شد.");
  }

  async function pay() {
    const selectedAddress = addresses.find((item) => String(item.id) === addressId);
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
          ...(appliedDiscountCode ? { discountCode: appliedDiscountCode, } : {}),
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

  if (loading) return <div className="h-96 animate-pulse rounded-3xl bg-overlay" />;
  if (!cart) return <CheckoutState actionLabel="تلاش دوباره" message={message} onAction={() => void load()} title="امکان دریافت اطلاعات تسویه نبود" />;
  if (cart.items.length === 0) return <CheckoutState actionHref="/shop" actionLabel="رفتن به فروشگاه" message="پیش از تسویه، محصول موردنظر را به سبد اضافه کنید." title="سبد خرید شما خالی است" />;
  if (addresses.length === 0) return <CheckoutState actionHref="/profile/addresses" actionLabel="افزودن نشانی" message="برای محاسبه ارسال و ثبت سفارش، ابتدا یک نشانی به حساب خود اضافه کنید." title="نشانی تحویل ثبت نشده است" />;
  if (!preview) return <CheckoutState actionLabel="تلاش دوباره" message={message} onAction={() => void load()} title="پیش‌نمایش سفارش آماده نشد" />;
  if (preview.availableShippingMethods.length === 0) return <CheckoutState actionHref="/contact" actionLabel="تماس با پشتیبانی" message="در حال حاضر امکان ثبت سفارش نیست. لطفاً بعداً دوباره تلاش کنید." title="روش ارسال فعالی وجود ندارد" />;

  return (
    <div className="grid items-start gap-7 lg:grid-cols-[1.25fr_.75fr]">
      <div className="grid gap-6">
        <section className="rounded-3xl border bg-background p-5 shadow-[0_12px_40px_rgb(20_28_105_/_0.045)] md:p-7">
          <div className="flex items-center justify-between gap-4"><div><span className="text-xs font-black text-accent">مرحله ۱</span><h2 className="mt-1 text-xl font-black">نشانی تحویل</h2></div><Link className="text-xs font-black text-accent" href="/profile/addresses">مدیریت نشانی‌ها</Link></div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {addresses.map((address) => {
              const selected = String(address.id) === addressId;

              return <label key={String(address.id)} className={`relative cursor-pointer rounded-2xl border p-4 transition has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${selected ? "border-accent bg-accent/5" : "hover:border-accent/30"}`}><input checked={selected} className="sr-only" name="address" onChange={() => { const nextId = String(address.id); setAddressId(nextId); resetCheckoutIntent(); void updatePreview(nextId, shippingMethodId); }} type="radio" /><span className="flex items-center justify-between gap-3"><strong>{address.label || address.receiverName}</strong>{selected ? <CheckIcon className="size-5 text-accent" /> : null}</span><span className="mt-2 block text-xs leading-6 text-foreground/60">{address.province}، {address.city}، {address.fullAddress}</span></label>;
            })}
          </div>
        </section>

        <section className="rounded-3xl border bg-background p-5 shadow-[0_12px_40px_rgb(20_28_105_/_0.045)] md:p-7">
          <div><span className="text-xs font-black text-accent">مرحله ۲</span><h2 className="mt-1 text-xl font-black">روش ارسال</h2></div>
          <div className="mt-5 grid gap-3">
            {preview.availableShippingMethods.map((method) => {
              const selected = String(method.id) === shippingMethodId;

              return <label key={String(method.id)} className={`relative flex cursor-pointer items-center justify-between gap-5 rounded-2xl border p-4 transition has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${selected ? "border-accent bg-accent/5" : "hover:border-accent/30"}`}><input checked={selected} className="sr-only" name="shipping" onChange={() => { const nextId = String(method.id); setShippingMethodId(nextId); resetCheckoutIntent(); void updatePreview(addressId, nextId); }} type="radio" /><span><strong className="block">{method.title}</strong><span className="mt-1 block text-xs text-foreground/60">{method.deliveryEstimate}</span></span><span className="shrink-0 text-sm font-black text-accent">{method.price === 0 ? "رایگان" : formatMoney(method.price)}</span></label>;
            })}
          </div>
        </section>

        <section className="rounded-3xl border bg-background p-5 shadow-[0_12px_40px_rgb(20_28_105_/_0.045)] md:p-7">
          <div className="flex items-center justify-between"><div><span className="text-xs font-black text-accent">مرحله ۳</span><h2 className="mt-1 text-xl font-black">مرور اقلام</h2></div><Link className="text-xs font-black text-accent" href="/cart">ویرایش سبد</Link></div>
          <ul className="mt-5 divide-y">
            {cart.items.map((item) => (
              <li key={String(item.id)} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-overlay">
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
                  <p className="truncate text-sm font-black">{item.product.title}</p>
                  <p className="mt-1 text-xs text-foreground/60">{item.variant.title} · {formatNumber(item.quantity)} عدد</p>
                </div>
                <strong className="shrink-0 text-sm">{formatMoney(item.lineTotal)}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <aside className="rounded-3xl bg-surface p-5 text-surface-foreground shadow-[0_20px_60px_rgb(20_28_105_/_0.16)] lg:sticky lg:top-28 md:p-7">
        <h2 className="text-xl font-black">خلاصه پرداخت</h2>
        <dl aria-busy={previewPending} className={`mt-6 grid gap-3 text-sm transition-opacity ${previewPending ? "opacity-45" : ""}`}>
          <div className="flex justify-between"><dt className="text-muted">جمع کالاها</dt><dd className="font-black">{formatMoney(preview.subtotal)}</dd></div>
          {preview.discountAmount > 0 ? <div className="flex justify-between text-success-soft-foreground"><dt>تخفیف</dt><dd className="font-black">− {formatMoney(preview.discountAmount)}</dd></div> : null}
          <div className="flex justify-between"><dt className="text-muted">هزینه ارسال</dt><dd className="font-black">{preview.shippingAmount === 0 ? "رایگان" : formatMoney(preview.shippingAmount)}</dd></div>
          <div className="mt-2 flex justify-between border-t border-border pt-4 text-base"><dt className="font-black">مبلغ قابل پرداخت</dt><dd className="font-black">{formatMoney(preview.finalAmount)}</dd></div>
        </dl>
        <form className="mt-6 grid gap-2" onSubmit={(event) => void applyDiscount(event)}><label className="text-xs font-bold text-muted" htmlFor="checkout-discount">کد تخفیف</label><div className="flex gap-2"><input className="min-w-0 flex-1 rounded-xl border border-field-border bg-field px-3 py-3 text-sm text-field-foreground placeholder:text-field-placeholder" id="checkout-discount" onChange={(event) => setDiscountInput(event.target.value)} value={discountInput} /><button className="rounded-xl bg-background px-4 text-sm font-black text-foreground disabled:opacity-50" disabled={previewPending} type="submit">{appliedDiscountCode ? discountInput.trim() === appliedDiscountCode ? "حذف" : "تغییر" : "اعمال"}</button></div></form>
        {message ? <p aria-live="polite" className="mt-4 rounded-xl bg-surface-secondary px-3 py-3 text-xs leading-6">{message}</p> : null}
        <LegalConsent legalLinks={legalLinks} />
        <SubmitButton className="mt-6 w-full" isDisabled={previewPending} isPending={pending} onPress={() => void pay()} pendingLabel="در حال انتقال به درگاه…" type="button">پرداخت {formatMoney(preview.finalAmount)}</SubmitButton>
        <p className="mt-3 text-center text-[11px] leading-5 text-muted">موجودی، قیمت و شرایط تخفیف هنگام ثبت سفارش دوباره بررسی می‌شود.</p>
      </aside>
    </div>
  );
}

function LegalConsent({ legalLinks }: { legalLinks: ReadonlyArray<LegalLink> }) {
  const { privacyHref, termsHref } = legalConsentLinks(legalLinks);

  return (
    <p className="mt-6 text-xs leading-6 text-muted">
      با ثبت سفارش، <ConsentLink href={termsHref}>قوانین و مقررات</ConsentLink> و <ConsentLink href={privacyHref}>حریم خصوصی</ConsentLink> کلاهت‌باکس را می‌پذیرم.
    </p>
  );
}

function ConsentLink({ children, href }: { children: string; href: string | null }) {
  if (href === null) return children;

  return <Link className="font-black text-accent underline-offset-4 hover:underline" href={href} target="_blank">{children}</Link>;
}

function CheckoutState({ actionHref, actionLabel, message, onAction, title }: { actionHref?: string; actionLabel: string; message: string | null; onAction?: () => void; title: string }) {
  const actionClass = "mt-6 inline-flex min-h-13 items-center justify-center rounded-xl bg-accent px-6 font-black text-accent-foreground";

  return <div className="grid min-h-[28rem] place-items-center rounded-3xl border border-dashed bg-background p-8 text-center"><div className="max-w-md"><span className="mx-auto grid size-16 place-items-center rounded-full bg-accent/8 text-accent"><BagIcon className="size-7" /></span><h2 className="mt-5 text-2xl font-black">{title}</h2>{message ? <p className="mt-3 text-sm leading-7 text-foreground/60">{message}</p> : null}{actionHref ? <Link className={actionClass} href={actionHref}>{actionLabel}</Link> : <button className={actionClass} onClick={onAction} type="button">{actionLabel}</button>}</div></div>;
}
