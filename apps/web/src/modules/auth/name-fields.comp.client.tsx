"use client";

import { AuthField } from "./field.comp.client";

type NameFieldsProps = {
  firstName: string;
  isDisabled: boolean;
  lastName: string;
  onFirstNameChange: (value: string) => void;
  onLastNameChange: (value: string) => void;
};

export function NameFields({
  firstName,
  isDisabled,
  lastName,
  onFirstNameChange,
  onLastNameChange,
}: NameFieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <AuthField
        inputProps={{
          autoComplete: "given-name",
          maxLength: 100,
          onChange: (event) => onFirstNameChange(event.target.value),
          placeholder: "مثال: علی",
          value: firstName,
        }}
        isDisabled={isDisabled}
        isRequired
        label="نام"
      />
      <AuthField
        inputProps={{
          autoComplete: "family-name",
          maxLength: 100,
          onChange: (event) => onLastNameChange(event.target.value),
          placeholder: "مثال: محمدی",
          value: lastName,
        }}
        isDisabled={isDisabled}
        isRequired
        label="نام خانوادگی"
      />
    </div>
  );
}
