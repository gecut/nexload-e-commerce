"use client";

import { useState } from "react";

import { sanitizePhoneNumber } from "@/modules/auth/features";
import { findProvince, IRAN_PROVINCES } from "@nexload-sdk/persian/geo";

import type {
  AddressFieldErrors,
  AddressFormField,
  AddressFormValues,
  AddressPayload,
} from "./address.schema";
import type { AccountAddress } from "./profile.types";

import {
  addressFormFieldErrors,
  addressFormSchema,
  addressFormValues,
  toAddressPayload,
} from "./address.schema";

const provinces = IRAN_PROVINCES.map((province) => ({
  id: province.code,
  label: province.nameFa,
}));

export type AccountAddressFormOptions = {
  /** The address to change; none for a new one. It is read once, so another address needs a new form. */
  address?: AccountAddress | null;
  onSubmit: (payload: AddressPayload) => unknown;
};

/** The form of one address: its values, its checks and what goes to the shop. */
export function useAccountAddressForm({ address, onSubmit }: AccountAddressFormOptions) {
  const [values, setValues] = useState<AddressFormValues>(() =>
    addressFormValues(address),
  );
  const [errors, setErrors] = useState<AddressFieldErrors>({});

  function set(field: AddressFormField, value: string) {
    const next =
      field === "recipientPhone" ? sanitizePhoneNumber(value) : value;

    setValues((current) => ({ ...current, [field]: next }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function submit() {
    const result = addressFormSchema.safeParse(values);

    if (!result.success) {
      setErrors(addressFormFieldErrors(result.error));

      return;
    }

    void onSubmit(toAddressPayload(result.data));
  }

  return {
    errors,
    /** The chosen one of `provinces`, or null. */
    provinceId: findProvince(values.province)?.code ?? null,
    provinces,
    selectProvince: (id: null | number | string) =>
      set("province", findProvince(String(id))?.nameFa ?? ""),
    set,
    /** Sends a complete form; otherwise every field that is wrong gets its error. */
    submit,
    values,
  };
}

export type AccountAddressForm = ReturnType<typeof useAccountAddressForm>;
