"use client";

import { StatusMessage, useReturnedFocus } from "@/shared/ui";

import { useCompleteProfileForm } from "./complete-profile-form.feature.client";
import { NameFields } from "./name-fields.comp.client";
import { AuthSubmitButton } from "./submit-button.comp.client";

export function CompleteProfileForm() {
  const { firstName, isPending, lastName, notice, save, setFirstName, setLastName } = useCompleteProfileForm();

  const form = useReturnedFocus<HTMLFormElement>(isPending);

  return (
    <form
      className="grid gap-5"
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <NameFields
        firstName={firstName}
        isDisabled={isPending}
        lastName={lastName}
        onFirstNameChange={setFirstName}
        onLastNameChange={setLastName}
        size="lg"
      />

      {notice ? <StatusMessage tone={notice.tone}>{notice.text}</StatusMessage> : null}

      <AuthSubmitButton
        isPending={isPending}
        pendingLabel="در حال ذخیره…"
        size="lg"
      >
        ذخیره و ادامه
      </AuthSubmitButton>
    </form>
  );
}
