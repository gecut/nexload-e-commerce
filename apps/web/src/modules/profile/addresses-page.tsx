"use client";

import {
  Button,
  Card,
  Form,
  Input,
  Label,
  Modal,
  TextArea,
  TextField,
} from "@heroui/react";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import { useCallback, useState } from "react";

import type { StatusMessageTone } from "@/shared/ui/status-message";

import { sanitizePhoneNumber } from "@/modules/auth";
import { api, readableApiError } from "@/shared/lib/api.client";
import { EmptyState } from "@/shared/ui/empty-state";
import { Ltr } from "@/shared/ui/ltr";
import { PageHeader } from "@/shared/ui/page-header";
import { StatusMessage } from "@/shared/ui/status-message";

import type { Address } from "./_profile-types";

import {
  AccountSurface,
  ConfirmActionDialog,
  StatusChip,
} from "./_account-ui";

export type { Address };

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

export function AddressesPage({ initial }: { initial: Address[] }) {
  const [addresses, setAddresses] = useState(initial);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [deletingAddress, setDeletingAddress] = useState<Address | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [pendingAddressId, setPendingAddressId] = useState<Address["id"] | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: StatusMessageTone } | null>(null);

  const refresh = useCallback(async () => {
    try {
      setAddresses(await api.customers.listAddresses({}));
      setMessage(null);
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
    }
  }, []);

  async function saveAddress(values: AddressFormValues) {
    setPending(true);
    setMessage(null);
    try {
      if (editingAddress) {
        await api.customers.updateAddress({ addressId: editingAddress.id, ...values });
      } else {
        await api.customers.createAddress(values);
      }
      setModalOpen(false);
      setEditingAddress(null);
      await refresh();
      setMessage({ text: "نشانی با موفقیت ذخیره شد.", tone: "success" });
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  async function removeAddress() {
    if (!deletingAddress) return;
    setPendingAddressId(deletingAddress.id);
    setMessage(null);
    try {
      await api.customers.removeAddress({ addressId: deletingAddress.id });
      setDeletingAddress(null);
      await refresh();
      setMessage({ text: "نشانی حذف شد.", tone: "success" });
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPendingAddressId(null);
    }
  }

  async function setDefault(addressId: Address["id"]) {
    setPendingAddressId(addressId);
    setMessage(null);
    try {
      await api.customers.setDefaultAddress({ addressId });
      await refresh();
      setMessage({ text: "نشانی پیش‌فرض تغییر کرد.", tone: "success" });
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPendingAddressId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        className="pb-2"
        actions={
          <Button
            onPress={() => {
              setEditingAddress(null);
              setModalOpen(true);
              setMessage(null);
            }}
            variant="primary"
          >
            افزودن نشانی
          </Button>
        }
        description="نشانی پیش‌فرض در شروع تسویه حساب انتخاب می‌شود."
        eyebrow="تحویل سفارش"
        title="نشانی‌های من"
      />

      {message ? (
        <StatusMessage tone={message.tone}>{message.text}</StatusMessage>
      ) : null}

      <section className="space-y-4">
        <h2 className="type-section-title">نشانی‌های ذخیره‌شده</h2>
        {addresses.length > 0 ? (
          <ul className="grid gap-3">
            {addresses.map((address) => (
              <li key={String(address.id)}>
                <AccountSurface>
                  <Card.Header className="flex-row items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Card.Title>{address.label || address.receiverName}</Card.Title>
                      <Card.Description className="mt-2 break-words leading-7">
                        {address.province}، {address.city}، {address.fullAddress}
                      </Card.Description>
                    </div>
                    {address.isDefault ? (
                      <StatusChip status="success">
                        <CheckIcon className="me-1 inline size-3" />
                        پیش‌فرض
                      </StatusChip>
                    ) : null}
                  </Card.Header>
                  <Card.Content className="pt-0">
                    <p className="type-caption text-muted">
                      <Ltr>{address.phone}</Ltr> · <Ltr>{address.postalCode}</Ltr>
                    </p>
                  </Card.Content>
                  <Card.Footer className="flex flex-wrap gap-inline">
                    {!address.isDefault ? (
                      <Button
                        isDisabled={pendingAddressId !== null}
                        onPress={() => void setDefault(address.id)}
                        size="sm"
                        variant="secondary"
                      >
                        انتخاب پیش‌فرض
                      </Button>
                    ) : null}
                    <Button
                      onPress={() => {
                        setEditingAddress(address);
                        setModalOpen(true);
                        setMessage(null);
                      }}
                      size="sm"
                      variant="outline"
                    >
                      ویرایش
                    </Button>
                    <Button
                      isDisabled={pendingAddressId !== null}
                      onPress={() => setDeletingAddress(address)}
                      size="sm"
                      variant="danger"
                    >
                      حذف
                    </Button>
                  </Card.Footer>
                </AccountSurface>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<CheckIcon className="size-8" />}
            action={
              <Button
                onPress={() => {
                  setEditingAddress(null);
                  setModalOpen(true);
                }}
                variant="primary"
              >
                افزودن نشانی
              </Button>
            }
            description="برای تسویهٔ سریع‌تر، اولین نشانی خود را ثبت کنید."
            title="هنوز نشانی ثبت نشده است"
          />
        )}
      </section>

      <AddressFormModal
        key={`${modalOpen}-${editingAddress?.id ?? "new"}`}
        address={editingAddress}
        error={message?.tone === "danger" ? message.text : null}
        isOpen={modalOpen}
        isPending={pending}
        onOpenChange={setModalOpen}
        onSubmit={saveAddress}
      />

      <ConfirmActionDialog
        actionLabel="حذف نشانی"
        description="این نشانی برای همیشه حذف می‌شود و قابل بازگردانی نیست."
        isOpen={deletingAddress !== null}
        isPending={pendingAddressId !== null}
        onConfirm={removeAddress}
        onOpenChange={(open) => {
          if (!open) setDeletingAddress(null);
        }}
        title="حذف این نشانی؟"
      />
    </div>
  );
}

function AddressFormModal({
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
      : emptyForm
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
            <Modal.Heading>{address ? "ویرایش نشانی" : "افزودن نشانی"}</Modal.Heading>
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
                  onChange={(event) => update("receiverName", event.target.value)}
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
                  onChange={(event) => update("postalCode", event.target.value.replace(/\D/gu, ""))}
                  value={form.postalCode}
                  variant="secondary"
                />
              </TextField>
              <TextField className="sm:col-span-2" isRequired name="fullAddress">
                <Label>نشانی کامل</Label>
                <TextArea
                  className="min-h-28"
                  onChange={(event) => update("fullAddress", event.target.value)}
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
