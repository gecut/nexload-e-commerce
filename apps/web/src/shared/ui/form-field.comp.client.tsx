"use client";

import type { TextFieldProps } from "@heroui/react";

import { TextField } from "@heroui/react";

import { FormFieldLabel, FormFieldMessages, type FormFieldSlots } from "./_field-slots.comp";

type FormFieldProps = Omit<
  TextFieldProps,
  "children" | "className" | "isRequired"
> &
  FormFieldSlots & {
    children: React.ReactNode;
    className?: string;
  };

export function FormField({
  children,
  className = "",
  description,
  error,
  isRequired,
  label,
  ...props
}: FormFieldProps) {
  return (
    <TextField
      className={className}
      isInvalid={Boolean(error)}
      isRequired={isRequired}
      {...props}
    >
      <FormFieldLabel isRequired={isRequired} label={label} />
      {children}
      <FormFieldMessages description={description} error={error} />
    </TextField>
  );
}
