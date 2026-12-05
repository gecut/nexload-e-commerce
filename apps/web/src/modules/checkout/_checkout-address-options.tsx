"use client";

import { cn, Radio, RadioGroup } from "@heroui/react";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";

import type { CheckoutAddress } from "./_checkout-state";

export type CheckoutAddressOptionsProps = {
  addresses: ReadonlyArray<
    Pick<
      CheckoutAddress,
      "city" | "fullAddress" | "id" | "label" | "province" | "receiverName"
    >
  >;
  onChange: (addressId: string) => void;
  value: string;
};

/** One selectable tile per saved address. */
export function CheckoutAddressOptions({
  addresses,
  onChange,
  value,
}: CheckoutAddressOptionsProps) {
  return (
    <RadioGroup
      aria-label="نشانی تحویل"
      className="mt-5 grid gap-3 sm:grid-cols-2"
      name="address"
      onChange={onChange}
      value={value}
    >
      {addresses.map((address) => (
        <Radio
          key={String(address.id)}
          className="m-0 w-full items-stretch"
          value={String(address.id)}
        >
          <Radio.Content
            className={({ isFocusVisible, isHovered, isSelected }) =>
              cn(
                "rounded-card relative m-0 block w-full cursor-pointer border p-4 text-start font-normal transition outline-none",
                isFocusVisible && "outline-accent outline-2 outline-offset-2",
                isSelected
                  ? "border-accent bg-accent/5"
                  : isHovered && "border-accent/30",
              )
            }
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
          </Radio.Content>
        </Radio>
      ))}
    </RadioGroup>
  );
}
