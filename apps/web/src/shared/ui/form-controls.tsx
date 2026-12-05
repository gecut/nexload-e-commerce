"use client";

import type {
  ButtonProps,
  InputProps,
  TextAreaProps,
  TextFieldProps,
} from "@heroui/react";

import { Button, Input, Label, TextArea, TextField } from "@heroui/react";

type FormFieldProps = Omit<TextFieldProps, "children" | "className"> & {
  children: React.ReactNode;
  className?: string;
  label: string;
};

type FormInputProps = InputProps;
type FormTextAreaProps = TextAreaProps;

type SubmitButtonProps = Omit<ButtonProps, "className" | "isPending" | "type"> & {
  className?: string;
  isPending?: boolean;
  pendingLabel: string;
  type?: "button" | "submit";
  children: React.ReactNode;
};

export function FormField({ children, className = "", label, ...props }: FormFieldProps) {
  return (
    <TextField className={className} {...props}>
      <Label>{label}</Label>
      {children}
    </TextField>
  );
}

export function FormInput({ className = "", variant = "secondary", ...props }: FormInputProps) {
  return <Input className={className} variant={variant} {...props} />;
}

export function FormTextArea({
  className = "",
  variant = "secondary",
  ...props
}: FormTextAreaProps) {
  return <TextArea className={`min-h-32 ${className}`.trim()} variant={variant} {...props} />;
}

export function SubmitButton({
  children,
  className = "",
  isPending = false,
  pendingLabel,
  type = "submit",
  variant = "primary",
  ...props
}: SubmitButtonProps) {
  return (
    <Button
      className={`w-full font-semibold ${className}`.trim()}
      isDisabled={isPending}
      isPending={isPending}
      type={type}
      variant={variant}
      {...props}
    >
      {isPending ? pendingLabel : children}
    </Button>
  );
}
