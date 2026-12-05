"use client";

import {
  Button,
  Form,
  Input,
  Label,
  Modal,
  TextArea,
  TextField,
} from "@heroui/react";
import { useState } from "react";

import { sanitizePhoneNumber } from "@/modules/auth";
import { StatusMessage } from "@/shared/ui/status-message";

import type { Address } from "./_profile-types";

export type AddressFormValues = {
  city: string;
  fullAddress: string;
  label: string;
  phone: string;
  plaque?: string;
  postalCode: string;
  province: string;
  receiverName: string;
  unit?: string;
};

export type AddressFormModalProps = {
  address?: Address | null;
  error?: string | null;
  isOpen: boolean;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: AddressFormValues) => Promise<void>;
};

const emptyForm: AddressFormValues = {
  city: "",
  fullAddress: "",
  label: "",
  phone: "",
  postalCode: "",
  province: "",
  receiverName: "",
};

export function AddressFormModal({
  address,
  error,
  isOpen,
  isPending,
  onOpenChange,
  onSubmit,
}: AddressFormModalProps) {
  const [form, setForm] = useState<AddressFormValues>(() =>
    address
      ? {
          city: address.city,
          fullAddress: address.fullAddress,
          label: address.label ?? "",
          phone: address.phone ?? "",
          postalCode: address.postalCode ?? "",
          province: address.province,
          receiverName: address.receiverName,
        }
      : emptyForm,
  );

  function update(field: keyof AddressFormValues, value: string) {
    if (field === "phone") {
      setForm((current) => ({ ...current, phone: sanitizePhoneNumber(value) }));
    } else {
      setForm((current) => ({ ...current, [field]: value }));
    }
  }

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange} variant="blur">
      <Modal.Container placement="auto" scroll="inside" size="lg">
        <Modal.Dialog>
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>
              {address ? "ویرایش نشانی" : "افزودن نشانی"}
            </Modal.Heading>
            <p className="type-body text-muted">
              اطلاعات تحویل را دقیق وارد کنید تا سفارش بدون تأخیر ارسال شود.
            </p>
          </Modal.Header>
          <Form
            onSubmit={(event) => {
              event.preventDefault();
              void onSubmit(form);
            }}
          >
            <Modal.Body className="grid gap-4 sm:grid-cols-2">
              <TextField className="sm:col-span-2" name="label">
                <Label>عنوان نشانی</Label>
                <Input
                  maxLength={100}
                  onChange={(event) => update("label", event.target.value)}
                  placeholder="خانه یا محل کار"
                  value={form.label}
                  variant="secondary"
                />
              </TextField>
              <TextField isRequired name="receiverName">
                <Label>نام گیرنده</Label>
                <Input
                  autoComplete="name"
                  onChange={(event) =>
                    update("receiverName", event.target.value)
                  }
                  value={form.receiverName}
                  variant="secondary"
                />
              </TextField>
              <TextField isRequired name="phone">
                <Label>شماره تماس</Label>
                <Input
                  autoComplete="tel"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={11}
                  onChange={(event) => update("phone", event.target.value)}
                  placeholder="09123456789"
                  value={form.phone}
                  variant="secondary"
                />
              </TextField>
              <TextField isRequired name="province">
                <Label>استان</Label>
                <Input
                  onChange={(event) => update("province", event.target.value)}
                  value={form.province}
                  variant="secondary"
                />
              </TextField>
              <TextField isRequired name="city">
                <Label>شهر</Label>
                <Input
                  onChange={(event) => update("city", event.target.value)}
                  value={form.city}
                  variant="secondary"
                />
              </TextField>
              <TextField isRequired name="postalCode">
                <Label>کد پستی</Label>
                <Input
                  autoComplete="postal-code"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={10}
                  onChange={(event) =>
                    update("postalCode", event.target.value.replace(/\D/gu, ""))
                  }
                  value={form.postalCode}
                  variant="secondary"
                />
              </TextField>
              <TextField
                className="sm:col-span-2"
                isRequired
                name="fullAddress"
              >
                <Label>نشانی کامل</Label>
                <TextArea
                  className="min-h-28"
                  onChange={(event) =>
                    update("fullAddress", event.target.value)
                  }
                  value={form.fullAddress}
                  variant="secondary"
                />
              </TextField>
              {error ? (
                <StatusMessage className="sm:col-span-2" tone="danger">
                  {error}
                </StatusMessage>
              ) : null}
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
