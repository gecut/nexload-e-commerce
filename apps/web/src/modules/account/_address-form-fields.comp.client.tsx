"use client";

import type { Key } from "@heroui/react";

import { Modal } from "@heroui/react";
import { addressBounds } from "@repo/contracts/address-bounds";

import {
  FormField,
  FormInput,
  FormSelect,
  FormTextArea,
  StatusRegion,
} from "@/shared/ui";
import { findProvince, IRAN_PROVINCES } from "@nexload-sdk/persian/geo";

import type {
  AddressFieldErrors,
  AddressFormField,
  AddressFormValues,
} from "./address.schema";

const provinceOptions = IRAN_PROVINCES.map((province) => ({
  id: province.code,
  label: province.nameFa,
}));

export type AddressFormFieldsProps = {
  error?: string | null;
  fieldErrors: AddressFieldErrors;
  form: AddressFormValues;
  onSelectProvince: (key: Key | null) => void;
  onUpdate: (field: AddressFormField, value: string) => void;
};

export function AddressFormFields({
  error,
  fieldErrors,
  form,
  onSelectProvince,
  onUpdate,
}: AddressFormFieldsProps) {
  return (
    <Modal.Body className="grid gap-4 sm:grid-cols-2">
      <FormField
        className="sm:col-span-2"
        error={fieldErrors.label}
        label="عنوان نشانی"
        name="label"
      >
        <FormInput
          maxLength={addressBounds.label.maxLength}
          onChange={(event) => onUpdate("label", event.target.value)}
          placeholder="خانه یا محل کار"
          value={form.label}
        />
      </FormField>
      <FormField
        error={fieldErrors.recipientFirstName}
        isRequired
        label="نام گیرنده"
        name="recipientFirstName"
      >
        <FormInput
          autoComplete="given-name"
          onChange={(event) =>
            onUpdate("recipientFirstName", event.target.value)
          }
          value={form.recipientFirstName}
        />
      </FormField>
      <FormField
        error={fieldErrors.recipientLastName}
        isRequired
        label="نام خانوادگی گیرنده"
        name="recipientLastName"
      >
        <FormInput
          autoComplete="family-name"
          onChange={(event) =>
            onUpdate("recipientLastName", event.target.value)
          }
          value={form.recipientLastName}
        />
      </FormField>
      <FormField
        error={fieldErrors.recipientPhone}
        isRequired
        label="شماره تماس"
        name="recipientPhone"
      >
        <FormInput
          autoComplete="tel"
          dir="ltr"
          inputMode="numeric"
          onChange={(event) =>
            onUpdate("recipientPhone", event.target.value)
          }
          placeholder="۰۹۱۲۳۴۵۶۷۸۹"
          value={form.recipientPhone}
        />
      </FormField>
      <FormSelect
        error={fieldErrors.province}
        isRequired
        label="استان"
        name="province"
        onChange={onSelectProvince}
        options={provinceOptions}
        placeholder="انتخاب استان"
        value={findProvince(form.province)?.code ?? null}
      />
      <FormField
        error={fieldErrors.city}
        isRequired
        label="شهر"
        name="city"
      >
        <FormInput
          onChange={(event) => onUpdate("city", event.target.value)}
          value={form.city}
        />
      </FormField>
      <FormField
        error={fieldErrors.postalCode}
        isRequired
        label="کد پستی"
        name="postalCode"
      >
        <FormInput
          autoComplete="postal-code"
          dir="ltr"
          inputMode="numeric"
          onChange={(event) => onUpdate("postalCode", event.target.value)}
          value={form.postalCode}
        />
      </FormField>
      <FormField
        className="sm:col-span-2"
        error={fieldErrors.addressLine}
        isRequired
        label="نشانی"
        name="addressLine"
      >
        <FormTextArea
          className="min-h-28"
          onChange={(event) =>
            onUpdate("addressLine", event.target.value)
          }
          value={form.addressLine}
        />
      </FormField>
      <FormField
        error={fieldErrors.plaque}
        isRequired
        label="پلاک"
        name="plaque"
      >
        <FormInput
          onChange={(event) => onUpdate("plaque", event.target.value)}
          value={form.plaque}
        />
      </FormField>
      <FormField error={fieldErrors.unit} label="واحد" name="unit">
        <FormInput
          onChange={(event) => onUpdate("unit", event.target.value)}
          value={form.unit}
        />
      </FormField>
      <StatusRegion
        className="sm:col-span-2"
        message={error ? { text: error, tone: "danger" } : null}
      />
    </Modal.Body>
  );
}
