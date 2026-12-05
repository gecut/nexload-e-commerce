"use client";

import { InputGroup } from "@heroui/react";
import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";

import { FormField } from "@/shared/ui/form-controls";
import { toEnglishDigits } from "@nexload-sdk/persian/digits";

export function sanitizePhoneNumber(input: string): string {
  let digits = toEnglishDigits(input).replace(/[^0-9]/g, "");

  if (digits.startsWith("0098")) {
    digits = `0${digits.slice(4)}`;
  } else if (digits.startsWith("98") && digits.length > 2) {
    digits = `0${digits.slice(2)}`;
  }

  return digits.slice(0, 11);
}

type PhoneFieldProps = {
  disabled?: boolean;
  isRequired?: boolean;
  label?: string;
  name?: string;
  onChange: (value: string) => void;
  value: string;
  variant?: "primary" | "secondary";
};

export function PhoneField({
  disabled = false,
  isRequired = true,
  label = "شماره موبایل",
  name = "phone",
  onChange,
  value,
  variant = "secondary",
}: PhoneFieldProps) {
  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const raw = event.target.value;
    const sanitized = sanitizePhoneNumber(raw);
    onChange(sanitized);
  }

  return (
    <FormField
      isDisabled={disabled}
      isRequired={isRequired}
      label={label}
      name={name}
    >
      <InputGroup variant={variant}>
        <InputGroup.Prefix>
          <PhoneIcon className="text-muted size-4" />
        </InputGroup.Prefix>
        <InputGroup.Input
          autoComplete="tel"
          dir="ltr"
          inputMode="numeric"
          maxLength={11}
          onChange={handleChange}
          placeholder="۰۹۱۲۳۴۵۶۷۸۹"
          value={value}
        />
      </InputGroup>
    </FormField>
  );
}
