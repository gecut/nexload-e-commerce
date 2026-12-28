"use client";

import { RadioGroup } from "@heroui/react";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";

import { RadioTile } from "@/shared/ui";

/** A saved address as plain data, so the checkout and the custom-order review share the tiles. */
export type CheckoutAddressOption = {
  city: string;
  fullAddress: string;
  id: number | string;
  label?: null | string;
  province: string;
  receiverName: string;
};

export type CheckoutAddressOptionsProps = {
  addresses: ReadonlyArray<CheckoutAddressOption>;
  /**
   * `soft` (default): white tiles inside the checkout's grey form card. `option`: the open-page
   * builder look (`RadioTile` `option`), solid accent once selected.
   */
  appearance?: "option" | "soft";
  /** The choice is made, for example because the order is already placed. */
  isDisabled?: boolean;
  onChange: (addressId: string) => void;
  value: string;
};

/** One selectable tile per saved address. */
export function CheckoutAddressOptions({
  addresses,
  appearance = "soft",
  isDisabled = false,
  onChange,
  value,
}: CheckoutAddressOptionsProps) {
  return (
    <RadioGroup
      aria-label="نشانی تحویل"
      className={`${appearance === "option" ? "mt-3" : "mt-5"} grid gap-3 sm:grid-cols-2`}
      isDisabled={isDisabled}
      name="address"
      onChange={onChange}
      value={value}
    >
      {addresses.map((address) => (
        <RadioTile
          key={String(address.id)}
          appearance={appearance}
          className={
            appearance === "option"
              ? "block p-4"
              : "bg-surface data-[hovered=true]:not-data-[selected=true]:bg-surface/70 block p-4"
          }
          radius="card"
          value={String(address.id)}
        >
          {({ isSelected }) => (
            <>
              <span className="flex items-center justify-between gap-3">
                <strong>{address.label || address.receiverName}</strong>
                {isSelected ? (
                  <CheckCircle
                    className={`${appearance === "option" ? "text-current" : "text-accent"} size-5`}
                  />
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
