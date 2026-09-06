"use client";

import { Button, Input, Label, TextArea, TextField } from "@heroui/react";

import type {
  ButtonProps,
  InputProps,
  TextAreaProps,
  TextFieldProps,
} from "@heroui/react";

type FormFieldProps = Omit<TextFieldProps, "children" | "className"> & {
  children: React.ReactNode
  className?: string
  label: string
};

type FormInputProps = Omit<InputProps, "className"> & {
  className?: string
};

type FormTextAreaProps = Omit<TextAreaProps, "className"> & {
  className?: string
};

type SubmitButtonProps = Omit<ButtonProps, "className" | "isPending" | "type"> & {
  className?: string
  isPending?: boolean
  pendingLabel: string
  type?: "button" | "submit"
};

export function FormField({ children, className = "", label, ...props }: FormFieldProps) {
  return (
    <TextField className={`grid gap-2 ${className}`} {...props}>
      <Label className="text-sm font-bold text-foreground">{label}</Label>
      {children}
    </TextField>
  );
}

export function FormInput({ className = "", ...props }: FormInputProps) {
  return <Input className={`min-h-12 w-full rounded-field border border-field-border bg-field px-4 text-foreground shadow-none ${className}`} {...props} />;
}

export function FormTextArea({ className = "", ...props }: FormTextAreaProps) {
  return <TextArea className={`min-h-36 w-full resize-y rounded-field border border-field-border bg-field px-4 py-3 text-foreground shadow-none ${className}`} {...props} />;
}

export function SubmitButton({
  children,
  className = "",
  isPending = false,
  pendingLabel,
  type = "submit",
  ...props
}: SubmitButtonProps) {
  return (
    <Button
      className={`min-h-13 rounded-xl px-6 font-black ${className}`}
      isPending={isPending}
      type={type}
      {...props}
    >
      {isPending ? pendingLabel : children}
    </Button>
  );
}
