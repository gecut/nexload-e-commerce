"use client";

import { Button } from "@heroui/react";
import { useState } from "react";

import { PageHeader, StatusMessage } from "@/shared/ui";

import type { AddressPayload } from "./address.schema";
import type { AccountAddress } from "./profile.types";

import { AddressList } from "./_address-list.comp.client";
import { AddressFormDialog } from "./address-form-dialog.comp.client";
import { useAccountAddresses } from "./addresses.feature.client";
import { ConfirmActionDialog } from "./confirm-action-dialog.comp.client";

export function AddressesPage({ initial }: { initial: AccountAddress[] }) {
  const { addresses, clearNotice, isSaving, notice, pendingAddressId, remove, save, setDefault } = useAccountAddresses(initial);
  const [editingAddress, setEditingAddress] = useState<AccountAddress | null>(
    null,
  );
  const [deletingAddress, setDeletingAddress] = useState<AccountAddress | null>(
    null,
  );
  const [modalOpen, setModalOpen] = useState(false);

  async function saveAddress(payload: AddressPayload) {
    if (!(await save(editingAddress?.id ?? null, payload))) return;
    setModalOpen(false);
    setEditingAddress(null);
  }

  async function removeAddress() {
    if (deletingAddress && (await remove(deletingAddress.id))) setDeletingAddress(null);
  }

  function openForm(address: AccountAddress | null) {
    setEditingAddress(address);
    setModalOpen(true);
    clearNotice();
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
        title="نشانی‌های من"
      />

      {notice ? (
        <StatusMessage tone={notice.tone}>{notice.text}</StatusMessage>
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
        error={notice?.tone === "danger" ? notice.text : null}
        isOpen={modalOpen}
        isPending={isSaving}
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
