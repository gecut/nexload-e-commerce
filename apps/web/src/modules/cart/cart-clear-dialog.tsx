"use client";

import { AlertDialog, Button } from "@heroui/react";
import { TrashBinTrash as TrashIcon } from "@solar-icons/react-perf/category/ui/Linear";

import { AlertDialogCloseTrigger } from "@/shared/ui/dialog-close-trigger";
import { StatusRegion } from "@/shared/ui/status-region";

export type CartClearDialogProps = {
  /** Why the last clear failed; the dialog stays open to show it. */
  error: string | null;
  isOpen: boolean;
  isPending: boolean;
  onConfirm: () => void | Promise<void>;
  onOpenChange: (isOpen: boolean) => void;
};

export function CartClearDialog({
  error,
  isOpen,
  isPending,
  onConfirm,
  onOpenChange,
}: CartClearDialogProps) {
  return (
    <AlertDialog.Backdrop
      isDismissable={!isPending}
      isKeyboardDismissDisabled={isPending}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <AlertDialog.Container>
        <AlertDialog.Dialog className="sm:max-w-md">
          <AlertDialog.Header>
            <AlertDialog.Icon status="danger" />
            <AlertDialog.Heading>خالی کردن سبد خرید؟</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>
            <p className="text-muted type-body">
              آیا از حذف تمام اقلام موجود در سبد خرید خود اطمینان دارید؟ با تأیید
              این عملیات، کلیه کالاهای انتخابی شما از سبد خرید پاک خواهند شد.
            </p>
            <StatusRegion
              className={error ? "mt-3" : undefined}
              message={error ? { text: error, tone: "danger" } : null}
            />
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <Button isDisabled={isPending} slot="close" variant="tertiary">
              انصراف
            </Button>
            <Button
              className="gap-2 cursor-pointer font-semibold"
              isDisabled={isPending}
              onPress={() => void onConfirm()}
              variant="danger"
            >
              <TrashIcon className="size-4" />
              <span>{isPending ? "در حال حذف..." : "بله، خالی شود"}</span>
            </Button>
          </AlertDialog.Footer>
          <AlertDialogCloseTrigger />
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
