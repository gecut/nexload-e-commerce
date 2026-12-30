"use client";

import { AlertDialog, Button } from "@heroui/react";

import { AlertDialogCloseTrigger, FormField, FormTextArea } from "@/shared/ui";

export type OrderCancelDialogProps = {
  canConfirm: boolean;
  isOpen: boolean;
  isPending: boolean;
  onConfirm: () => Promise<void>;
  onOpenChange: (open: boolean) => void;
  onReasonChange: (reason: string) => void;
  reason: string;
};

export function OrderCancelDialog({
  canConfirm,
  isOpen,
  isPending,
  onConfirm,
  onOpenChange,
  onReasonChange,
  reason,
}: OrderCancelDialogProps) {
  return (
  <AlertDialog.Backdrop
    isDismissable={false}
    isKeyboardDismissDisabled
    isOpen={isOpen}
    onOpenChange={onOpenChange}
  >
    <AlertDialog.Container>
      <AlertDialog.Dialog className="sm:max-w-md">
        <AlertDialog.Header>
          <AlertDialog.Icon status="danger" />
          <AlertDialog.Heading>لغو این سفارش؟</AlertDialog.Heading>
        </AlertDialog.Header>
        <AlertDialog.Body>
          <p className="type-body text-muted">
            با تأیید شما، سفارش لغو و موجودی اقلام بازگردانده می‌شود.
          </p>
          <FormField
            className="mt-4"
            isRequired
            label="دلیل لغو"
            name="reason"
          >
            <FormTextArea
              className="min-h-24"
              maxLength={500}
              minLength={3}
              onChange={(event) => onReasonChange(event.target.value)}
              value={reason}
            />
          </FormField>
        </AlertDialog.Body>
        <AlertDialog.Footer>
          <Button slot="close" variant="tertiary">
            انصراف
          </Button>
          <Button
            isDisabled={!canConfirm}
            onPress={() => void onConfirm()}
            variant="danger"
          >
            {isPending ? "در حال ثبت…" : "ثبت لغو سفارش"}
          </Button>
        </AlertDialog.Footer>
        <AlertDialogCloseTrigger />
      </AlertDialog.Dialog>
    </AlertDialog.Container>
  </AlertDialog.Backdrop>
  );
}
