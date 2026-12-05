"use client";

import { RadioGroup } from "@heroui/react";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";

import { RadioTile } from "@/shared/ui/radio-tile";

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
        <RadioTile
          key={String(address.id)}
          className="data-[selected=true]:bg-accent/5 block p-4"
          radius="card"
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
        </RadioTile>
      ))}
    </RadioGroup>
  );
}
