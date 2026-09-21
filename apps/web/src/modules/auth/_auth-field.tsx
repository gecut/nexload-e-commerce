"use client";

import { Input, Label, TextField } from "@heroui/react";

import type { InputProps, TextFieldProps } from "@heroui/react";

type AuthFieldProps = Omit<TextFieldProps, "children" | "className"> & {
  inputProps?: InputProps
  label: string
};

export function AuthField({ inputProps, label, ...props }: AuthFieldProps) {
  const { className = "", ...resolvedInputProps } = inputProps ?? {};

  return (
    <TextField className="grid gap-2" {...props}>
      <Label className="text-sm font-bold text-foreground">{label}</Label>
      <Input
        className={`min-h-12 w-full rounded-field border border-border bg-field px-4 text-foreground shadow-none ${className}`}
        {...resolvedInputProps}
      />
    </TextField>
  );
}
