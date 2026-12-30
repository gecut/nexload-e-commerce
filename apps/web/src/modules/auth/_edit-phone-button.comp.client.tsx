"use client";

import { flushSync } from "react-dom";

import { TextButton } from "@/shared/ui";

import { phoneFieldSelector } from "./phone-field.comp.client";

export type EditPhoneButtonProps = {
  isPending: boolean;
  /** Goes back to the step of the number. */
  onEdit: () => void;
};

/** The way from the code back to the number. The step of the code goes with this button, so the focus goes to the number. */
export function EditPhoneButton({ isPending, onEdit }: EditPhoneButtonProps) {
  return (
    <TextButton
      className="text-accent min-h-control-sm inline-flex cursor-pointer items-center font-semibold"
      isPending={isPending}
      onPress={({ target }) => {
        // The page below an open dialog may hold another number.
        const place = target.closest('[role="dialog"], main') ?? document;

        flushSync(onEdit);
        place.querySelector<HTMLInputElement>(phoneFieldSelector)?.focus();
      }}
      type="button"
    >
      ویرایش شماره
    </TextButton>
  );
}
