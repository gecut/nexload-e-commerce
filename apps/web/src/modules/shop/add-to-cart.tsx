"use client";

import { useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";

type Variant = {
  active?: boolean
  id: number | string
  stockQuantity: number
  title: string
};

export function AddToCart({ variants }: { variants: Variant[] }) {
  const available = variants.filter((variant) => variant.active !== false && variant.stockQuantity > 0);
  const [variantId, setVariantId] = useState(String(available[0]?.id ?? ""));
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function add() {
    const variant = available.find((item) => String(item.id) === variantId);
    if (!variant) return;
    setPending(true);
    try {
      await api.cart.setItem({ quantity: 1, variantId: variant.id });
      setMessage("محصول به سبد خرید اضافه شد.");
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  if (available.length === 0) return <p>این محصول فعلاً موجود نیست.</p>;

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-2xl border bg-white p-4">
      <label className="flex-1 space-y-2">
        <span className="text-sm">انتخاب مدل</span>
        <select
          className="w-full rounded-xl border px-4 py-3"
          onChange={(event) => setVariantId(event.target.value)}
          value={variantId}
        >
          {available.map((variant) => (
            <option key={String(variant.id)} value={String(variant.id)}>{variant.title}</option>
          ))}
        </select>
      </label>
      <button
        className="rounded-xl bg-zinc-900 px-5 py-3 text-white disabled:opacity-50"
        disabled={pending}
        onClick={() => void add()}
        type="button"
      >
        {pending ? "در حال افزودن…" : "افزودن به سبد"}
      </button>
      {message ? <p aria-live="polite" className="w-full text-sm">{message}</p> : null}
    </div>
  );
}
