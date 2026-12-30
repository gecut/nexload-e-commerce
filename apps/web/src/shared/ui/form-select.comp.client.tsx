"use client";

import type { SelectProps } from "@heroui/react";

import { ListBox, Select } from "@heroui/react";

import { FormFieldLabel, FormFieldMessages, type FormFieldSlots } from "./_field-slots.comp";

type FormSelectOption = { id: string; label: string };

type FormSelectProps = Omit<
  SelectProps<FormSelectOption>,
  "children" | "className" | "isRequired" | "items"
> &
  FormFieldSlots & {
    className?: string;
    options: ReadonlyArray<FormSelectOption>;
  };

export function FormSelect({
  className = "",
  description,
  error,
  isRequired,
  label,
  options,
  variant = "secondary",
  ...props
}: FormSelectProps) {
  return (
    <Select
      className={className}
      fullWidth
      isInvalid={Boolean(error)}
      isRequired={isRequired}
      variant={variant}
      {...props}
    >
      <FormFieldLabel isRequired={isRequired} label={label} />
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <FormFieldMessages description={description} error={error} />
      <Select.Popover>
        <ListBox>
          {options.map((option) => (
            <ListBox.Item
              key={option.id}
              id={option.id}
              textValue={option.label}
            >
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
