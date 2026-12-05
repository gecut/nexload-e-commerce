import type { ComponentProps } from "react";

import { AlertDialog, Modal } from "@heroui/react";

/** The spoken name of every storefront dialog close button; HeroUI's default is the English "Close". */
export const DIALOG_CLOSE_LABEL = "بستن";

/** `Modal.CloseTrigger` named «بستن». */
export function ModalCloseTrigger(
  props: ComponentProps<typeof Modal.CloseTrigger>,
) {
  return <Modal.CloseTrigger aria-label={DIALOG_CLOSE_LABEL} {...props} />;
}

/** `AlertDialog.CloseTrigger` named «بستن». */
export function AlertDialogCloseTrigger(
  props: ComponentProps<typeof AlertDialog.CloseTrigger>,
) {
  return (
    <AlertDialog.CloseTrigger aria-label={DIALOG_CLOSE_LABEL} {...props} />
  );
}
