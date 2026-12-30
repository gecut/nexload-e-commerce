"use client";

import { AlertDialog, Button } from "@heroui/react";

import { AlertDialogCloseTrigger, FormField, FormTextArea, StatusMessage } from "@/shared/ui";

import { cancelReasonBounds } from "./_cancel-reason.util";

export type OrderCancelDialogProps = {
  canConfirm: boolean;
  /** Why the reason was refused. */
  error: null | string;
  /** What a cancellation does. */
  explanation: string;
  isOpen: boolean;
  isPending: boolean;
  onConfirm: () => Promise<void>;
  onOpenChange: (open: boolean) => void;
  onReasonChange: (reason: string) => void;
  reason: string;
  /** Why the shop did not cancel the order. */
  refusal: null | string;
};

export function OrderCancelDialog({
  canConfirm,
  error,
  explanation,
  isOpen,
  isPending,
  onConfirm,
  onOpenChange,
  onReasonChange,
  reason,
  refusal,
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
          <p className="type-body text-muted">{explanation}</p>
          <FormField
            className="mt-4"
            error={error ?? undefined}
            isRequired
            label="دلیل لغو"
            name="reason"
          >
            <FormTextArea
              className="min-h-24"
              maxLength={cancelReasonBounds.maxLength}
              minLength={cancelReasonBounds.minLength}
              onChange={(event) => onReasonChange(event.target.value)}
              value={reason}
            />
          </FormField>
          {refusal ? (
            <StatusMessage className="mt-4" tone="danger">
              {refusal}
            </StatusMessage>
          ) : null}
        </AlertDialog.Body>
        <AlertDialog.Footer>
          <Button slot="close" variant="tertiary">
            انصراف
          </Button>
          <Button
            isDisabled={!canConfirm && !isPending}
            isPending={isPending}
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
