"use client";

import { InputGroup, Label, TextField } from "@heroui/react";
import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";

import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { isValidIranMobile } from "@nexload-sdk/persian/mobile";

export function sanitizePhoneNumber(input: string): string {
  let digits = toEnglishDigits(input).replace(/[^0-9]/g, "");

  if (digits.startsWith("0098")) {
    digits = `0${digits.slice(4)}`;
  } else if (digits.startsWith("98") && digits.length > 2) {
    digits = `0${digits.slice(2)}`;
  }

  return digits.slice(0, 11);
}

/** Whether `input` is a complete Iranian mobile number; Persian digits and the `+98` prefix are accepted. */
export function isAuthMobile(input: string): boolean {
  return isValidIranMobile(input);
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
