"use client";

import type { ComponentProps } from "react";

import { Spinner } from "@heroui/react";

import { SubmitButton } from "@/shared/ui/form-controls";

type AuthSubmitButtonProps = Omit<
  ComponentProps<typeof SubmitButton>,
  "pendingLabel"
> & {
  pendingLabel?: string;
};

/** The shared submit button with a spinner beside the pending label. */
export function AuthSubmitButton({
  children,
  pendingLabel,
  ...props
}: AuthSubmitButtonProps) {
  return (
    <SubmitButton
      pendingLabel={
        <span className="inline-flex items-center justify-center gap-2">
          <Spinner size="sm" />
          <span>{pendingLabel ?? children}</span>
        </span>
      }
      {...props}
    >
      {children}
    </SubmitButton>
  );
}
