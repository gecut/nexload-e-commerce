"use client";

import { AuthField } from "./field.comp.client";
import { NAME_MAX_LENGTH } from "./name-length.constants";

type NameFieldsProps = {
  firstName: string;
  isDisabled: boolean;
  lastName: string;
  onFirstNameChange: (value: string) => void;
  onLastNameChange: (value: string) => void;
  /** `lg` on the auth pages and the inline sign-in, beside the tall phone field. */
  size?: "lg" | "md";
};

export function NameFields({
  firstName,
  isDisabled,
  lastName,
  onFirstNameChange,
  onLastNameChange,
  size = "md",
}: NameFieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <AuthField
        inputProps={{
          autoComplete: "given-name",
          maxLength: NAME_MAX_LENGTH,
          onChange: (event) => onFirstNameChange(event.target.value),
          placeholder: "مثال: علی",
          value: firstName,
        }}
        isDisabled={isDisabled}
        isRequired
        label="نام"
        size={size}
      />
      <AuthField
        inputProps={{
          autoComplete: "family-name",
          maxLength: NAME_MAX_LENGTH,
          onChange: (event) => onLastNameChange(event.target.value),
          placeholder: "مثال: محمدی",
          value: lastName,
        }}
        isDisabled={isDisabled}
        isRequired
        label="نام خانوادگی"
        size={size}
      />
    </div>
  );
}
