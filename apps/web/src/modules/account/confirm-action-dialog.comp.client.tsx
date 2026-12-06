"use client";

import { AlertDialog, Button } from "@heroui/react";
import { useState } from "react";

import { AlertDialogCloseTrigger, StatusMessage } from "@/shared/ui";

export type ConfirmActionDialogProps = {
  actionLabel: string;
  description: string;
  isOpen: boolean;
  isPending?: boolean;
  onConfirm: () => Promise<void>;
  onOpenChange: (open: boolean) => void;
  title: string;
};

export function ConfirmActionDialog({
  actionLabel,
  description,
  isOpen,
  isPending = false,
  onConfirm,
  onOpenChange,
  title,
}: ConfirmActionDialogProps) {
  const [error, setError] = useState<string | null>(null);

  return (
    <AlertDialog.Backdrop
      isDismissable={false}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <AlertDialog.Container>
        <AlertDialog.Dialog className="sm:max-w-md">
          <AlertDialog.Header>
            <AlertDialog.Icon status="danger" />
            <AlertDialog.Heading>{title}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>
            <p className="type-body text-muted">{description}</p>
            {error ? (
              <StatusMessage className="mt-4" tone="danger">
                {error}
              </StatusMessage>
            ) : null}
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <Button isDisabled={isPending} slot="close" variant="tertiary">
              انصراف
            </Button>
            <Button
              isDisabled={isPending}
              onPress={() =>
                void onConfirm().catch(() =>
                  setError("عملیات انجام نشد. دوباره تلاش کنید."),
                )
              }
              variant="danger"
            >
              {isPending ? "در حال انجام…" : actionLabel}
            </Button>
          </AlertDialog.Footer>
          <AlertDialogCloseTrigger />
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
