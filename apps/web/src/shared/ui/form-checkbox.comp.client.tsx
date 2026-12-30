"use client";

import type { CheckboxProps } from "@heroui/react";

import { Checkbox } from "@heroui/react";

import { FormFieldLabel, FormFieldMessages, type FormFieldSlots } from "./_field-slots.comp";

type FormCheckboxProps = Omit<
  CheckboxProps,
  "children" | "className" | "isRequired"
> &
  FormFieldSlots & {
    className?: string;
  };

export function FormCheckbox({
  className = "",
  description,
  error,
  isRequired,
  label,
  ...props
}: FormCheckboxProps) {
  return (
    <Checkbox
      className={className}
      isInvalid={Boolean(error)}
      isRequired={isRequired}
      {...props}
    >
      <Checkbox.Content>
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
        <FormFieldLabel isRequired={isRequired} label={label} />
      </Checkbox.Content>
      <FormFieldMessages description={description} error={error} />
    </Checkbox>
  );
}
