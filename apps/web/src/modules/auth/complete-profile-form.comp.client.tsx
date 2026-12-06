"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { authReturnParam, getSafeReturnUrl } from "@/shared/lib";
import { browserApi, readableApiError } from "@/shared/lib/client";
import { StatusMessage } from "@/shared/ui";

import { NameFields } from "./name-fields.comp.client";
import { AuthSubmitButton } from "./submit-button.comp.client";

export function CompleteProfileForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = getSafeReturnUrl(searchParams.get(authReturnParam));

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setPending(true);

    try {
      await browserApi.customers.completeProfile({ firstName, lastName });
      router.push(returnUrl ?? "/profile");
      router.refresh();
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  const canSubmit = firstName.trim().length > 0 && lastName.trim().length > 0;

  return (
    <form className="space-y-5" onSubmit={(event) => void submit(event)}>
      <NameFields
        firstName={firstName}
        isDisabled={pending}
        lastName={lastName}
        onFirstNameChange={setFirstName}
        onLastNameChange={setLastName}
      />

      <AuthSubmitButton
        isDisabled={!canSubmit}
        isPending={pending}
        pendingLabel="در حال ذخیره اطلاعات…"
      >
        تکمیل حساب و ورود به فروشگاه
      </AuthSubmitButton>

      {message ? <StatusMessage tone="danger">{message}</StatusMessage> : null}
    </form>
  );
}
