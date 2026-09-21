"use client";

import { AuthField } from "./_auth-field";

type PhoneFieldProps = {
  disabled?: boolean
  onChange: (value: string) => void
  value: string
};

export function PhoneField({ disabled = false, onChange, value }: PhoneFieldProps) {
  return (
    <AuthField
      inputProps={{
        autoComplete: "tel",
        dir: "ltr",
        inputMode: "tel",
        onChange: (event) => onChange(event.target.value),
        pattern: "(?:\\+98|0)?9[0-9]{9}",
        placeholder: "09123456789",
        value,
      }}
      isDisabled={disabled}
      isRequired
      label="شماره موبایل"
    />
  );
}
