"use client";

import { RadioGroup } from "@heroui/react";
import { match } from "ts-pattern";

import { Money } from "@/shared/ui/money";
import { RadioTile } from "@/shared/ui/radio-tile";
import { StatusMessage } from "@/shared/ui/status-message";

import type { CheckoutPreview } from "./_checkout-state";

export type CheckoutShippingOptionsProps = {
  methods: ReadonlyArray<
    Pick<
      CheckoutPreview["availableShippingMethods"][number],
      | "deliveryEstimate"
      | "description"
      | "id"
      | "paymentMode"
      | "price"
      | "title"
    >
  >;
  onChange: (shippingMethodId: string) => void;
  value: string;
};

/**
 * One selectable tile per shipping method the preview offers. No method serves
 * the chosen address: a warning takes the tiles' place, and the address picker
 * above stays usable so the customer can choose another address.
 */
export function CheckoutShippingOptions({
  methods,
  onChange,
  value,
}: CheckoutShippingOptionsProps) {
  if (methods.length === 0)
    return (
      <StatusMessage
        className="mt-5"
        title="روش ارسال فعالی وجود ندارد"
        tone="warning"
      >
        برای این نشانی روش ارسالی در دسترس نیست. نشانی دیگری انتخاب کنید یا با
        پشتیبانی تماس بگیرید.
      </StatusMessage>
    );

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
            {method.description ? (
              <span className="type-caption text-muted mt-1 block">
                {method.description}
              </span>
            ) : null}
            <span className="type-caption text-muted mt-1 block">
              {method.deliveryEstimate}
            </span>
            {match(method.paymentMode)
              .with("pay-on-delivery", () => (
                <span className="type-caption text-accent mt-1 block">
                  پرداخت هزینه ارسال هنگام تحویل
                </span>
              ))
              .with("prepaid", () => null)
              .exhaustive()}
          </span>
          <span className="type-body text-accent shrink-0 font-semibold">
            {match(method.paymentMode)
              // Paid to the carrier on delivery: the preview price is 0, but it is not free.
              .with("pay-on-delivery", () => "پس‌کرایه")
              .with("prepaid", () =>
                method.price === 0 ? "رایگان" : <Money amount={method.price} />,
              )
              .exhaustive()}
          </span>
        </RadioTile>
      ))}
    </RadioGroup>
  );
}
