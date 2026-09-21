"use client";

import { useState } from "react";

import { AuthField } from "./_auth-field";
import { AuthStatus } from "./_auth-status";
import { AuthSubmitButton } from "./_auth-submit-button";

import { api, readableApiError } from "@/shared/lib/api.client";

export function CompleteProfileForm() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setPending(true);

    try {
      await api.customers.completeProfile({ firstName, lastName });
      window.location.assign("/profile");
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  return (
    <form className="grid gap-5 sm:grid-cols-2" onSubmit={(event) => void submit(event)}>
      <AuthField
        inputProps={{
          autoComplete: "given-name",
          maxLength: 100,
          onChange: (event) => setFirstName(event.target.value),
          value: firstName,
        }}
        isRequired
        label="نام"
      />
      <AuthField
        inputProps={{
          autoComplete: "family-name",
          maxLength: 100,
          onChange: (event) => setLastName(event.target.value),
          value: lastName,
        }}
        isRequired
        label="نام خانوادگی"
      />
      <AuthSubmitButton className="sm:col-span-2" isPending={pending} pendingLabel="در حال ذخیره…">
        ذخیره و ادامه
      </AuthSubmitButton>
      {message ? <div className="sm:col-span-2"><AuthStatus>{message}</AuthStatus></div> : null}
    </form>
  );
}
