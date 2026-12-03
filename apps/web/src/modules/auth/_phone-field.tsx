"use client";

import { InputGroup, Label, TextField } from "@heroui/react";
import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export function sanitizePhoneNumber(input: string): string {
  let digits = "";

  for (const char of input) {
    const pIndex = PERSIAN_DIGITS.indexOf(char);

    if (pIndex !== -1) {
      digits += String(pIndex);
      continue;
    }
    const aIndex = ARABIC_DIGITS.indexOf(char);

    if (aIndex !== -1) {
      digits += String(aIndex);
      continue;
    }
    if (char >= "0" && char <= "9") {
      digits += char;
    }
  }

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
    <TextField isDisabled={disabled} isRequired={isRequired} name={name}>
      <Label>{label}</Label>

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
          placeholder="09123456789"
          value={value}
        />
      </InputGroup>
    </TextField>
  );
}
