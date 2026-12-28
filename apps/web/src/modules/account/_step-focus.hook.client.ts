"use client";

import { useEffect, useRef } from "react";

import { focusFirstInvalidField } from "@/shared/ui";

import type { ChangeErrors } from "./_change.util";

type StepFocusOptions = {
  errors: ChangeErrors;
  /** A disabled field takes no focus, so the move waits for the end of the request. */
  isPending: boolean;
  step: string;
};

/**
 * Keeps the focus with the customer: on the first field of a step when the step opens, and on the refused field, or on
 * the whole form, when a request comes back with an error. Give the returned ref to a block with `tabIndex={-1}`.
 */
export function useStepFocus({ errors, isPending, step }: StepFocusOptions) {
  const fields = useRef<HTMLDivElement>(null);
  const focusedStep = useRef<string | null>(null);

  useEffect(() => {
    if (isPending) return;
    if (focusedStep.current !== step) {
      focusedStep.current = step;
      (
        fields.current?.querySelector<HTMLElement>("input") ?? fields.current
      )?.focus();
    }
    if (
      Object.keys(errors).length > 0 &&
      !focusFirstInvalidField(fields.current)
    )
      fields.current?.focus();
  }, [errors, isPending, step]);

  return fields;
}
