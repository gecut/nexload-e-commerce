"use client";

import { Modal } from "@heroui/react";
import { addressBounds } from "@repo/contracts/address-bounds";

import {
  FormField,
  FormInput,
  FormSelect,
  FormTextArea,
  StatusRegion,
} from "@/shared/ui";

import type { AccountAddressForm } from "./address-form.feature.client";

export type AddressFormFieldsProps = {
  error?: string | null;
  form: AccountAddressForm;
};

export function AddressFormFields({
  error,
  form,
}: AddressFormFieldsProps) {
  const { errors, provinceId, provinces, selectProvince, set, values } = form;

  return (
    <Modal.Body className="grid gap-4 sm:grid-cols-2">
      <FormField
        className="sm:col-span-2"
        error={errors.label}
        label="عنوان نشانی"
        name="label"
      >
        <FormInput
          maxLength={addressBounds.label.maxLength}
          onChange={(event) => set("label", event.target.value)}
          placeholder="خانه یا محل کار"
          value={values.label}
        />
      </FormField>
      <FormField
        error={errors.recipientFirstName}
        isRequired
        label="نام گیرنده"
        name="recipientFirstName"
      >
        <FormInput
          autoComplete="given-name"
          onChange={(event) =>
            set("recipientFirstName", event.target.value)
          }
          value={values.recipientFirstName}
        />
      </FormField>
      <FormField
        error={errors.recipientLastName}
        isRequired
        label="نام خانوادگی گیرنده"
        name="recipientLastName"
      >
        <FormInput
          autoComplete="family-name"
          onChange={(event) =>
            set("recipientLastName", event.target.value)
          }
          value={values.recipientLastName}
        />
      </FormField>
      <FormField
        error={errors.recipientPhone}
        isRequired
        label="شماره تماس"
        name="recipientPhone"
      >
        <FormInput
          autoComplete="tel"
          dir="ltr"
          inputMode="numeric"
          onChange={(event) =>
            set("recipientPhone", event.target.value)
          }
          placeholder="۰۹۱۲۳۴۵۶۷۸۹"
          value={values.recipientPhone}
        />
      </FormField>
      <FormSelect
        error={errors.province}
        isRequired
        label="استان"
        name="province"
        onChange={selectProvince}
        options={provinces}
        placeholder="انتخاب استان"
        value={provinceId}
      />
      <FormField
        error={errors.city}
        isRequired
        label="شهر"
        name="city"
      >
        <FormInput
          onChange={(event) => set("city", event.target.value)}
          value={values.city}
        />
      </FormField>
      <FormField
        error={errors.postalCode}
        isRequired
        label="کد پستی"
        name="postalCode"
      >
        <FormInput
          autoComplete="postal-code"
          dir="ltr"
          inputMode="numeric"
          onChange={(event) => set("postalCode", event.target.value)}
          value={values.postalCode}
        />
      </FormField>
      <FormField
        className="sm:col-span-2"
        error={errors.addressLine}
        isRequired
        label="نشانی"
        name="addressLine"
      >
        <FormTextArea
          className="min-h-28"
          onChange={(event) =>
            set("addressLine", event.target.value)
          }
          value={values.addressLine}
        />
      </FormField>
      <FormField
        error={errors.plaque}
        isRequired
        label="پلاک"
        name="plaque"
      >
        <FormInput
          onChange={(event) => set("plaque", event.target.value)}
          value={values.plaque}
        />
      </FormField>
      <FormField error={errors.unit} label="واحد" name="unit">
        <FormInput
          onChange={(event) => set("unit", event.target.value)}
          value={values.unit}
        />
      </FormField>
      <StatusRegion
        className="sm:col-span-2"
        message={error ? { text: error, tone: "danger" } : null}
      />
    </Modal.Body>
  );
}
