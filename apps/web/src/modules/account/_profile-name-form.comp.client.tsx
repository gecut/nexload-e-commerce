"use client";

import { AuthSubmitButton, NameFields } from "@/modules/auth";
import { StatusRegion, useReturnedFocus } from "@/shared/ui";

import { useAccountProfileName } from "./profile-name.feature.client";

type ProfileNameFormProps = {
  currentName: string | null;
  onUpdated: (fullName: string) => void;
};

export function ProfileNameForm({
  currentName,
  onUpdated,
}: ProfileNameFormProps) {
  const { firstName, isPending, lastName, notice, setFirstName, setLastName, submit } = useAccountProfileName({ onUpdated });

  const form = useReturnedFocus<HTMLFormElement>(isPending);

  return (
    <form
      className="space-y-4"
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {currentName ? (
        <p className="type-body text-muted">نام فعلی: {currentName}</p>
      ) : null}
      <NameFields
        firstName={firstName}
        isDisabled={isPending}
        lastName={lastName}
        onFirstNameChange={setFirstName}
        onLastNameChange={setLastName}
      />

      <AuthSubmitButton isPending={isPending} pendingLabel="در حال ذخیره…">
        ذخیره نام
      </AuthSubmitButton>

      <StatusRegion message={notice} />
    </form>
  );
}
