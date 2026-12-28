"use client";

import { Lock } from "@solar-icons/react-perf/category/security/Linear";

import { AuthField } from "@/modules/auth";
import { TextButton } from "@/shared/ui";

export type PasswordProofProps = {
  error: string | undefined;
  isPending: boolean;
  onChange: (password: string) => void;
  /** For a customer who forgot the password: a code to the current number proves the same. */
  onForgotten: () => void;
  value: string;
};

/** The current password, the first proof the phone and the password card ask for. */
export function PasswordProof({
  error,
  isPending,
  onChange,
  onForgotten,
  value,
}: PasswordProofProps) {
  return (
    <div className="grid justify-items-start gap-2">
      <AuthField
        className="w-full"
        error={error}
        inputProps={{
          autoComplete: "current-password",
          onChange: (event) => onChange(event.target.value),
          type: "password",
          value,
        }}
        isDisabled={isPending}
        isRequired
        label="رمز فعلی"
        prefixIcon={<Lock className="size-5" />}
        size="lg"
      />
      <TextButton
        className="text-accent type-caption min-h-control-sm font-semibold"
        isDisabled={isPending}
        onPress={onForgotten}
        type="button"
      >
        رمز را به یاد ندارم، کد بفرستید
      </TextButton>
    </div>
  );
}
