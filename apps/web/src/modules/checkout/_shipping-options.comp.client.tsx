"use client";

import type { ComponentProps } from "react";

import { RadioGroup } from "@heroui/react";
import { match } from "ts-pattern";

import { RadioTile, ShippingAmount, StatusMessage } from "@/shared/ui";

type ShippingPaymentMode = NonNullable<
  ComponentProps<typeof ShippingAmount>["paymentMode"]
>;

/** A shipping method as plain data, so the checkout and the custom-order review share the tiles. */
export type CheckoutShippingOption = {
  deliveryEstimate: string;
  description?: null | string;
  id: number | string;
  paymentMode: ShippingPaymentMode;
  /** Integer Toman. */
  price: number;
  title: string;
};

export type CheckoutShippingOptionsProps = {
  /** As `CheckoutAddressOptions`: `soft` in the checkout card, `option` on the open builder page. */
  appearance?: "option" | "soft";
  /** The choice is made, for example because the order is already placed. */
  isDisabled?: boolean;
  methods: ReadonlyArray<CheckoutShippingOption>;
  onChange: (shippingMethodId: string) => void;
  value: string;
};

/**
 * One selectable tile per shipping method the preview offers. No method serves
 * the chosen address: a warning takes the tiles' place, and the address picker
 * above stays usable so the customer can choose another address.
 */
export function CheckoutShippingOptions({
  appearance = "soft",
  isDisabled = false,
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
      className={`${appearance === "option" ? "mt-3" : "mt-5"} grid gap-3`}
      isDisabled={isDisabled}
      name="shipping"
      onChange={onChange}
      value={value}
    >
      {methods.map((method) => (
        <RadioTile
          key={String(method.id)}
          appearance={appearance}
          className={
            appearance === "option"
              ? "flex items-center justify-between gap-5 p-4"
              : "bg-surface data-[hovered=true]:not-data-[selected=true]:bg-surface/70 flex items-center justify-between gap-5 p-4"
          }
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
            <ShippingAmount
              amount={method.price}
              paymentMode={method.paymentMode}
            />
          </span>
        </RadioTile>
      ))}
    </RadioGroup>
  );
}
