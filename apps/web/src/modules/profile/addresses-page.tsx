"use client";

import { Button } from "@heroui/react";
import { useCallback, useState } from "react";

import type { StatusMessageState } from "@/shared/ui/status-message";

import { api, readableApiError } from "@/shared/lib/api.client";
import { PageHeader } from "@/shared/ui/page-header";
import { StatusMessage } from "@/shared/ui/status-message";

import type { AddressFormValues } from "./_address-form-dialog";
import type { Address } from "./_profile-types";

import { ConfirmActionDialog } from "./_account-ui";
import { AddressFormDialog } from "./_address-form-dialog";
import { AddressList } from "./_address-list";

export function AddressesPage({ initial }: { initial: Address[] }) {
  const [addresses, setAddresses] = useState(initial);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [deletingAddress, setDeletingAddress] = useState<Address | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [pendingAddressId, setPendingAddressId] = useState<
    Address["id"] | null
  >(null);
  const [message, setMessage] = useState<StatusMessageState | null>(null);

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
        await api.customers.updateAddress({
          addressId: editingAddress.id,
          ...values,
        });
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

  function openForm(address: Address | null) {
    setEditingAddress(address);
    setModalOpen(true);
    setMessage(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        className="pb-2"
        actions={
          <Button onPress={() => openForm(null)} variant="primary">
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

      <AddressList
        addresses={addresses}
        onAdd={() => {
          setEditingAddress(null);
          setModalOpen(true);
        }}
        onDelete={setDeletingAddress}
        onEdit={openForm}
        onSetDefault={(addressId) => void setDefault(addressId)}
        pendingAddressId={pendingAddressId}
      />

      <AddressFormDialog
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
