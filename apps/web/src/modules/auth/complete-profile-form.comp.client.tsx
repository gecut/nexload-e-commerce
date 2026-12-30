"use client";

import { StatusMessage } from "@/shared/ui";

import { useCompleteProfileForm } from "./complete-profile-form.feature.client";
import { NameFields } from "./name-fields.comp.client";
import { AuthSubmitButton } from "./submit-button.comp.client";

export function CompleteProfileForm() {
  const { firstName, isPending, lastName, notice, save, setFirstName, setLastName } = useCompleteProfileForm();

  return (
    <form
      className="grid gap-5"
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
