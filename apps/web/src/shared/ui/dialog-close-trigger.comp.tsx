import type { ComponentProps } from "react";

import { AlertDialog, Modal } from "@heroui/react";

import { CLOSE_LABEL } from "./close-labels.constants";

/** `Modal.CloseTrigger` named «بستن». */
export function ModalCloseTrigger(
  props: ComponentProps<typeof Modal.CloseTrigger>,
) {
  return <Modal.CloseTrigger aria-label={CLOSE_LABEL} {...props} />;
}

/** `AlertDialog.CloseTrigger` named «بستن». */
export function AlertDialogCloseTrigger(
  props: ComponentProps<typeof AlertDialog.CloseTrigger>,
) {
  return (
    <AlertDialog.CloseTrigger aria-label={CLOSE_LABEL} {...props} />
  );
}
