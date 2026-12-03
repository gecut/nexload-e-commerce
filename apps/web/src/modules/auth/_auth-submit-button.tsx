"use client";

import type { ButtonProps } from "@heroui/react";

import { Button, Spinner } from "@heroui/react";

type AuthSubmitButtonProps = Omit<ButtonProps, "children"> & {
  children: React.ReactNode;
  isPending?: boolean;
  pendingLabel?: string;
};

export function AuthSubmitButton({
  children,
  className = "",
  isDisabled,
  isPending = false,
  pendingLabel,
  variant = "primary",
  ...props
}: AuthSubmitButtonProps) {
  return (
    <Button
      className={`w-full ${className}`.trim()}
      isDisabled={isDisabled || isPending}
      isPending={isPending}
      type="submit"
      variant={variant}
      {...props}
    >
      {isPending ? (
        <span className="inline-flex items-center justify-center gap-2">
          <Spinner size="sm" />
          <span>{pendingLabel ?? children}</span>
        </span>
      ) : (
        children
      )}
    </Button>
  );
}
