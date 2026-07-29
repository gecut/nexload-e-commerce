"use client";

import { useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";

type Address = Awaited<ReturnType<typeof api.customers.listAddresses>>[number];
type Cart = Awaited<ReturnType<typeof api.cart.get>>;
type Preview = Awaited<ReturnType<typeof api.checkout.preview>>;

export function CheckoutPanel() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [cart, setCart] = useState<Cart | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [addressId, setAddressId] = useState("");
  const [shippingMethodId, setShippingMethodId] = useState("");
  const [message, setMessage] = useState("در حال دریافت سبد خرید…");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    void Promise.all([
      api.cart.get({}),
      api.customers.listAddresses({}),
    ]).then(async ([nextCart, nextAddresses]) => {
      setCart(nextCart);
      setAddresses(nextAddresses);
      const selectedAddress = nextAddresses.find((item) => item.isDefault) ?? nextAddresses[0];
      if (!selectedAddress) {
        setMessage("ابتدا یک نشانی در حساب کاربری ثبت کنید.");
        return;
      }
      setAddressId(String(selectedAddress.id));
      const nextPreview = await api.checkout.preview({ addressId: selectedAddress.id });
      setPreview(nextPreview);
      setShippingMethodId(String(nextPreview.availableShippingMethods[0]?.id ?? ""));
      setMessage("");
    }).catch((error) => setMessage(readableApiError(error)));
  }, []);

  async function updatePreview(nextAddressId: string, nextShippingId: string) {
    const selectedAddress = addresses.find((item) => String(item.id) === nextAddressId);
    const selectedShipping = preview?.availableShippingMethods.find(
      (item) => String(item.id) === nextShippingId,
    );
    if (!selectedAddress) return;
    try {
      const nextPreview = await api.checkout.preview({
        addressId: selectedAddress.id,
        ...(selectedShipping ? { shippingMethodId: selectedShipping.id } : {}),
      });
      setPreview(nextPreview);
    } catch (error) {
      setMessage(readableApiError(error));
    }
  }

  async function pay() {
    const selectedAddress = addresses.find((item) => String(item.id) === addressId);
    const selectedShipping = preview?.availableShippingMethods.find(
      (item) => String(item.id) === shippingMethodId,
    );
    if (!selectedAddress || !selectedShipping) return;
    setPending(true);
    try {
      const order = await api.checkout.placeOrder({
        addressId: selectedAddress.id,
        idempotencyKey: crypto.randomUUID(),
        shippingMethodId: selectedShipping.id,
      });
      const attempt = await api.payments.createAttempt({
        idempotencyKey: crypto.randomUUID(),
        orderId: order.id,
      });
      window.location.assign(attempt.redirectUrl);
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  if (message) return <p aria-live="polite">{message}</p>;
  if (!cart || !preview) return null;

  return (
    <div className="space-y-6">
      <ul className="space-y-3">
        {cart.items.map((item) => (
          <li key={String(item.id)} className="flex justify-between rounded-xl border p-3">
            <span>{item.product.title} × {item.quantity.toLocaleString("fa-IR")}</span>
            <span>{item.lineTotal.toLocaleString("fa-IR")} ریال</span>
          </li>
        ))}
      </ul>
      <label className="block space-y-2">
        <span>نشانی تحویل</span>
        <select
          className="w-full rounded-xl border px-4 py-3"
          onChange={(event) => {
            setAddressId(event.target.value);
            void updatePreview(event.target.value, shippingMethodId);
          }}
          value={addressId}
        >
          {addresses.map((item) => (
            <option key={String(item.id)} value={String(item.id)}>
              {item.label || `${item.province}، ${item.city}`}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-2">
        <span>روش ارسال</span>
        <select
          className="w-full rounded-xl border px-4 py-3"
          onChange={(event) => {
            setShippingMethodId(event.target.value);
            void updatePreview(addressId, event.target.value);
          }}
          value={shippingMethodId}
        >
          {preview.availableShippingMethods.map((method) => (
            <option key={String(method.id)} value={String(method.id)}>{method.title}</option>
          ))}
        </select>
      </label>
      <div className="space-y-2 rounded-2xl bg-zinc-100 p-4">
        <p>جمع کالاها: {preview.subtotal.toLocaleString("fa-IR")} ریال</p>
        <p>ارسال: {preview.shippingAmount.toLocaleString("fa-IR")} ریال</p>
        <p className="font-bold">مبلغ نهایی: {preview.finalAmount.toLocaleString("fa-IR")} ریال</p>
      </div>
      <button
        className="w-full rounded-xl bg-zinc-900 px-5 py-3 text-white disabled:opacity-50"
        disabled={pending || cart.items.length === 0}
        onClick={() => void pay()}
        type="button"
      >
        {pending ? "در حال انتقال…" : "پرداخت"}
      </button>
    </div>
  );
}
