"use client";

import type { ButtonProps } from "@heroui/react";

import { Button } from "@heroui/react";

type SubmitButtonProps = Omit<
  ButtonProps,
  "className" | "isPending" | "type"
> & {
  className?: string;
  isPending?: boolean;
  /** Shown while pending; a node lets a caller add a spinner beside the text. */
  pendingLabel: React.ReactNode;
  type?: "button" | "submit";
  children: React.ReactNode;
};

export function SubmitButton({
  children,
  className = "",
  isDisabled = false,
  isPending = false,
  pendingLabel,
  type = "submit",
  variant = "primary",
  ...props
}: SubmitButtonProps) {
  return (
    <Button
      className={`w-full font-semibold ${className}`.trim()}
      // A caller's isDisabled adds to the pending state; it never re-enables a pending button.
      isDisabled={isPending || isDisabled}
      isPending={isPending}
      type={type}
      variant={variant}
      {...props}
    >
      {isPending ? pendingLabel : children}
    </Button>
  );
}
