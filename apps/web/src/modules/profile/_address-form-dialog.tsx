"use client";

import type { Key } from "@heroui/react";

import { Button, Form, Modal } from "@heroui/react";
import { addressBounds } from "@repo/contracts/address-bounds";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { sanitizePhoneNumber } from "@/modules/auth";
import { ModalCloseTrigger } from "@/shared/ui/dialog-close-trigger";
import { focusFirstInvalidField } from "@/shared/ui/focus-first-invalid-field";
import {
  FormField,
  FormInput,
  FormSelect,
  FormTextArea,
} from "@/shared/ui/form-controls";
import { StatusRegion } from "@/shared/ui/status-region";
import { findProvince, IRAN_PROVINCES } from "@nexload-sdk/persian/geo";

import type {
  AddressFieldErrors,
  AddressFormField,
  AddressFormValues,
  AddressPayload,
} from "./_address-schema";
import type { Address } from "./_profile-types";

import {
  addressFormFieldErrors,
  addressFormSchema,
  addressFormValues,
  toAddressPayload,
} from "./_address-schema";

export type AddressFormDialogProps = {
  address?: Address | null;
  error?: string | null;
  isOpen: boolean;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: AddressPayload) => Promise<void>;
};

const provinceOptions = IRAN_PROVINCES.map((province) => ({
  id: province.code,
  label: province.nameFa,
}));

export function AddressFormDialog({
  address,
  error,
  isOpen,
  isPending,
  onOpenChange,
  onSubmit,
}: AddressFormDialogProps) {
  const [form, setForm] = useState<AddressFormValues>(() =>
    addressFormValues(address),
  );
  const [fieldErrors, setFieldErrors] = useState<AddressFieldErrors>({});
  const formRef = useRef<HTMLFormElement>(null);

  function update(field: AddressFormField, value: string) {
    const next = field === "recipientPhone" ? sanitizePhoneNumber(value) : value;

    setForm((current) => ({ ...current, [field]: next }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  function selectProvince(key: Key | null) {
    update("province", findProvince(String(key))?.nameFa ?? "");
  }

  function submit() {
    const result = addressFormSchema.safeParse(form);

    if (!result.success) {
      // Commit the errors first, then move focus to the first invalid
      // field, so a screen reader announces it with its error text.
      flushSync(() => setFieldErrors(addressFormFieldErrors(result.error)));
      focusFirstInvalidField(formRef.current);

      return;
    }

    void onSubmit(toAddressPayload(result.data));
  }

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange} variant="blur">
      <Modal.Container placement="auto" scroll="inside" size="lg">
        <Modal.Dialog>
          <ModalCloseTrigger />
          <Modal.Header>
            <Modal.Heading>
              {address ? "ویرایش نشانی" : "افزودن نشانی"}
            </Modal.Heading>
            <p className="type-body text-muted">
              اطلاعات تحویل را دقیق وارد کنید تا سفارش بدون تأخیر ارسال شود.
            </p>
          </Modal.Header>
          {/* "aria": empty required fields show the schema's Persian message, not the browser's native one. */}
          {/* The form sits between the dialog and its body, so it must pass the */}
          {/* dialog's height down as a flex column, or the body cannot scroll. */}
          <Form
            ref={formRef}
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
            validationBehavior="aria"
          >
            <Modal.Body className="grid gap-4 sm:grid-cols-2">
              <FormField
                className="sm:col-span-2"
                error={fieldErrors.label}
                label="عنوان نشانی"
                name="label"
              >
                <FormInput
                  maxLength={addressBounds.label.maxLength}
                  onChange={(event) => update("label", event.target.value)}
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
                    update("recipientFirstName", event.target.value)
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
                    update("recipientLastName", event.target.value)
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
                    update("recipientPhone", event.target.value)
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
                onChange={selectProvince}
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
                  onChange={(event) => update("city", event.target.value)}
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
                  onChange={(event) => update("postalCode", event.target.value)}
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
                    update("addressLine", event.target.value)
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
                  onChange={(event) => update("plaque", event.target.value)}
                  value={form.plaque}
                />
              </FormField>
              <FormField error={fieldErrors.unit} label="واحد" name="unit">
                <FormInput
                  onChange={(event) => update("unit", event.target.value)}
                  value={form.unit}
                />
              </FormField>
              <StatusRegion
                className="sm:col-span-2"
                message={error ? { text: error, tone: "danger" } : null}
              />
            </Modal.Body>
            <Modal.Footer>
              <Button slot="close" variant="tertiary">
                انصراف
              </Button>
              <Button isDisabled={isPending} type="submit" variant="primary">
                {isPending ? "در حال ذخیره…" : "ذخیره نشانی"}
              </Button>
            </Modal.Footer>
          </Form>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
