"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { authReturnParam, getSafeReturnUrl } from "@/shared/lib";
import { browserApi, readableApiError, useAddressParam } from "@/shared/lib/client";
import { StatusMessage } from "@/shared/ui";

import { NameFields } from "./name-fields.comp.client";
import { AuthSubmitButton } from "./submit-button.comp.client";

export function CompleteProfileForm() {
  const router = useRouter();
  const returnUrl = getSafeReturnUrl(useAddressParam(authReturnParam));

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const canSubmit = firstName.trim().length > 0 && lastName.trim().length > 0;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) {
      setMessage("نام و نام خانوادگی را وارد کنید.");

      return;
    }

    setMessage(null);
    setPending(true);

    try {
      await browserApi.customers.completeProfile({ firstName, lastName });
      // Before the navigation: the router may keep «complete your profile first» for this address.
      router.refresh();
      router.push(returnUrl ?? "/profile");
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  return (
    <form className="grid gap-5" onSubmit={(event) => void submit(event)}>
      <NameFields
        firstName={firstName}
        isDisabled={pending}
        lastName={lastName}
        onFirstNameChange={setFirstName}
        onLastNameChange={setLastName}
        size="lg"
      />

      {message ? <StatusMessage tone="danger">{message}</StatusMessage> : null}

      <AuthSubmitButton
        isPending={pending}
        pendingLabel="در حال ذخیره…"
        size="lg"
      >
        ذخیره و ادامه
      </AuthSubmitButton>
    </form>
  );
}
