"use client";

import { RadioGroup } from "@heroui/react";

import { Money } from "@/shared/ui/money";
import { RadioTile } from "@/shared/ui/radio-tile";

import type { CheckoutPreview } from "./_checkout-state";

export type CheckoutShippingOptionsProps = {
  methods: ReadonlyArray<
    Pick<
      CheckoutPreview["availableShippingMethods"][number],
      "deliveryEstimate" | "id" | "price" | "title"
    >
  >;
  onChange: (shippingMethodId: string) => void;
  value: string;
};

/** One selectable tile per shipping method the preview offers. */
export function CheckoutShippingOptions({
  methods,
  onChange,
  value,
}: CheckoutShippingOptionsProps) {
  return (
    <RadioGroup
      aria-label="روش ارسال"
      className="mt-5 grid gap-3"
      name="shipping"
      onChange={onChange}
      value={value}
    >
      {methods.map((method) => (
        <RadioTile
          key={String(method.id)}
          className="data-[selected=true]:bg-accent/5 flex items-center justify-between gap-5 p-4"
          radius="card"
          value={String(method.id)}
        >
          <span>
            <strong className="block">{method.title}</strong>
            <span className="type-caption text-muted mt-1 block">
              {method.deliveryEstimate}
            </span>
          </span>
          <span className="type-body text-accent shrink-0 font-semibold">
            {method.price === 0 ? "رایگان" : <Money amount={method.price} />}
          </span>
        </RadioTile>
      ))}
    </RadioGroup>
  );
}
