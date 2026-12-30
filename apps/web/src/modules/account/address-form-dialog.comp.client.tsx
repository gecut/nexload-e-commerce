"use client";

import { Button, Form, Modal } from "@heroui/react";
import { useRef } from "react";

import { ModalCloseTrigger, submitWithFocus } from "@/shared/ui";

import type { AddressPayload } from "./address.schema";
import type { AccountAddress } from "./profile.types";

import { AddressFormFields } from "./_address-form-fields.comp.client";
import { useAccountAddressForm } from "./address-form.feature.client";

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
  const form = useAccountAddressForm({ address, onSubmit });
  const formRef = useRef<HTMLFormElement>(null);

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
              submitWithFocus(formRef.current, form.submit);
            }}
            validationBehavior="aria"
          >
            <AddressFormFields error={error} form={form} />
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
