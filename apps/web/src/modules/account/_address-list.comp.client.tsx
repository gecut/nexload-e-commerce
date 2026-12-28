"use client";

import { Button, Card } from "@heroui/react";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";

import { formatMobile } from "@/shared/lib";
import { EmptyState, Ltr, SectionHeader } from "@/shared/ui";

import type { AccountAddress } from "./profile.types";

import { AccountStatusChip } from "./status-chip.comp";
import { AccountSurface } from "./surface.comp";

export type AddressListProps = {
  addresses: AccountAddress[];
  /** Opens the empty form; shown only when there is no address yet. */
  onAdd: () => void;
  onDelete: (address: AccountAddress) => void;
  onEdit: (address: AccountAddress) => void;
  onSetDefault: (addressId: AccountAddress["id"]) => void;
  /** The address with a request in flight; any value disables the row actions. */
  pendingAddressId: AccountAddress["id"] | null;
};

export function AddressList({
  addresses,
  onAdd,
  onDelete,
  onEdit,
  onSetDefault,
  pendingAddressId,
}: AddressListProps) {
  return (
    <section className="space-y-4">
      <SectionHeader title="نشانی‌های ذخیره‌شده" />
      {addresses.length > 0 ? (
        <ul className="grid gap-3">
          {addresses.map((address) => (
            <li key={String(address.id)}>
              <AccountSurface>
                <Card.Header className="flex-row items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Card.Title>
                      {address.label || address.receiverName}
                    </Card.Title>
                    <Card.Description className="mt-2 leading-7 break-words">
                      {address.province}، {address.city}، {address.fullAddress}
                    </Card.Description>
                  </div>
                  {address.isDefault ? (
                    <AccountStatusChip status="success">
                      <CheckCircle className="me-1 inline size-3" />
                      پیش‌فرض
                    </AccountStatusChip>
                  ) : null}
                </Card.Header>
                <Card.Content className="pt-0">
                  <p className="type-caption text-muted">
                    <Ltr>{formatMobile(address.phone)}</Ltr> · <Ltr>{address.postalCode}</Ltr>
                  </p>
                </Card.Content>
                <Card.Footer className="gap-inline flex flex-wrap">
                  {!address.isDefault ? (
                    <Button
                      isDisabled={pendingAddressId !== null}
                      onPress={() => onSetDefault(address.id)}
                      size="sm"
                      variant="secondary"
                    >
                      انتخاب پیش‌فرض
                    </Button>
                  ) : null}
                  <Button
                    onPress={() => onEdit(address)}
                    size="sm"
                    variant="outline"
                  >
                    ویرایش
                  </Button>
                  <Button
                    isDisabled={pendingAddressId !== null}
                    onPress={() => onDelete(address)}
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
          icon={<CheckCircle className="size-8" />}
          action={
            <Button onPress={onAdd} variant="primary">
              افزودن نشانی
            </Button>
          }
          description="برای تسویهٔ سریع‌تر، اولین نشانی خود را ثبت کنید."
          title="هنوز نشانی ثبت نشده است"
        />
      )}
    </section>
  );
}
