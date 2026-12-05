"use client";

import { cn, Radio, RadioGroup } from "@heroui/react";

import { Money } from "@/shared/ui/money";

import type { CheckoutPreview } from "./_checkout-state";

export type CheckoutShippingOptionsProps = {
  methods: ReadonlyArray<
    Pick<CheckoutPreview["availableShippingMethods"][number], "deliveryEstimate" | "id" | "price" | "title">
  >;
  onChange: (shippingMethodId: string) => void;
  value: string;
};

/** One selectable tile per shipping method the preview offers. */
export function CheckoutShippingOptions({ methods, onChange, value }: CheckoutShippingOptionsProps) {
  return (
    <RadioGroup
      aria-label="روش ارسال"
      className="mt-5 grid gap-3"
      name="shipping"
      onChange={onChange}
      value={value}
    >
      {methods.map((method) => (
        <Radio key={String(method.id)} className="m-0 w-full items-stretch" value={String(method.id)}>
          <Radio.Content
            className={({ isFocusVisible, isHovered, isSelected }) =>
              cn(
                "rounded-card relative m-0 flex w-full cursor-pointer items-center justify-between gap-5 border p-4 text-start font-normal transition outline-none",
                isFocusVisible && "outline-accent outline-2 outline-offset-2",
                isSelected
                  ? "border-accent bg-accent/5"
                  : isHovered && "border-accent/30",
              )
            }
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
          </Radio.Content>
        </Radio>
      ))}
    </RadioGroup>
  );
}
