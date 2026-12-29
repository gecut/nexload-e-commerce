"use client";

import type { TextAreaProps } from "@heroui/react";

import { TextArea } from "@heroui/react";
import { cn } from "@heroui/styles";

/** A text area at least `min-h-32` tall; a caller's `min-h-*` replaces it (tailwind-merge). */
export function FormTextArea({
  className,
  variant = "secondary",
  ...props
}: TextAreaProps) {
  return (
    <TextArea
      className={cn("min-h-32", className)}
      variant={variant}
      {...props}
    />
  );
}
