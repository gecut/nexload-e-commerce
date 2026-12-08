"use client";

import type { Key } from "@heroui/react";

import { Button, Form, Modal } from "@heroui/react";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { sanitizePhoneNumber } from "@/modules/auth";
import { focusFirstInvalidField, ModalCloseTrigger } from "@/shared/ui";
import { findProvince } from "@nexload-sdk/persian/geo";

import type {
  AddressFieldErrors,
  AddressFormField,
  AddressFormValues,
  AddressPayload,
} from "./address.schema";
import type { AccountAddress } from "./profile.types";

import { AddressFormFields } from "./_address-form-fields.comp.client";
import {
  addressFormFieldErrors,
  addressFormSchema,
  addressFormValues,
  toAddressPayload,
} from "./address.schema";

export type AddressFormDialogProps = {
  address?: AccountAddress | null;
  error?: string | null;
  isOpen: boolean;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: AddressPayload) => Promise<void>;
};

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
    const next =
      field === "recipientPhone" ? sanitizePhoneNumber(value) : value;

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
        <Modal.Dialog className="form-card bg-surface-secondary">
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
            <AddressFormFields
              error={error}
              fieldErrors={fieldErrors}
              form={form}
              onSelectProvince={selectProvince}
              onUpdate={update}
            />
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
