"use client";

import type { InputProps } from "@heroui/react";

import { Input } from "@heroui/react";

export function FormInput({
  className = "",
  variant = "secondary",
  ...props
}: InputProps) {
  return <Input className={className} variant={variant} {...props} />;
}

type FormNumberInputProps = Omit<InputProps, "dir" | "inputMode" | "type">;

/** A whole-number input: digits stay left to right inside the RTL page. */
export function FormNumberInput(props: FormNumberInputProps) {
  return <FormInput dir="ltr" inputMode="numeric" type="text" {...props} />;
}
