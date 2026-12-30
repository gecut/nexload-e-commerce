"use client";

import { InputGroup } from "@heroui/react";
import { Phone } from "@solar-icons/react-perf/category/call/Linear";

import { FormField } from "@/shared/ui";

import { sanitizePhoneNumber } from "./phone-number.util";

type PhoneFieldProps = {
  disabled?: boolean;
  error?: string;
  isRequired?: boolean;
  label?: string;
  name?: string;
  onChange: (value: string) => void;
  value: string;
  variant?: "primary" | "secondary";
};

/** Finds the field of a sign-in form. */
export const phoneFieldSelector = 'input[name="phone"]';

/**
 * The mobile number, the whole task of its step: the tall control (control-lg), a larger digit size
 * and icon, left to right as the number is written, and the numeric keypad on a phone.
 */
export function PhoneField({
  disabled = false,
  error,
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
      error={error}
      isDisabled={disabled}
      isRequired={isRequired}
      label={label}
      name={name}
    >
      <InputGroup className="min-h-control-lg" variant={variant}>
        <InputGroup.Prefix>
          <Phone className="text-muted size-5" />
        </InputGroup.Prefix>
        <InputGroup.Input
          autoComplete="tel"
          className="type-section-title self-stretch font-semibold tracking-wide tabular-nums"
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
