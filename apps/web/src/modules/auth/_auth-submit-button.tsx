"use client";

import { Button } from "@heroui/react";

import type { ButtonProps } from "@heroui/react";

type AuthSubmitButtonProps = Omit<ButtonProps, "children" | "className" | "isPending" | "type"> & {
  children: React.ReactNode
  className?: string
  isPending?: boolean
  pendingLabel: string
};

export function AuthSubmitButton({
  children,
  className = "",
  isPending = false,
  pendingLabel,
  ...props
}: AuthSubmitButtonProps) {
  return (
    <Button
      className={`min-h-12 w-full rounded-field px-5 font-black ${className}`}
      isPending={isPending}
      type="submit"
      {...props}
    >
      {isPending ? pendingLabel : children}
    </Button>
  );
}
