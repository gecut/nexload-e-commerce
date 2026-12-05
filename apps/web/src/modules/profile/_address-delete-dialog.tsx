"use client";

import { ConfirmActionDialog } from "./_account-ui";

export type AddressDeleteDialogProps = {
  isOpen: boolean;
  isPending: boolean;
  onConfirm: () => Promise<void>;
  /** Called when the dialog closes without a confirmed delete. */
  onClose: () => void;
};

export function AddressDeleteDialog({
  isOpen,
  isPending,
  onClose,
  onConfirm,
}: AddressDeleteDialogProps) {
  return (
    <ConfirmActionDialog
      actionLabel="حذف نشانی"
      description="این نشانی برای همیشه حذف می‌شود و قابل بازگردانی نیست."
      isOpen={isOpen}
      isPending={isPending}
      onConfirm={onConfirm}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="حذف این نشانی؟"
    />
  );
}
