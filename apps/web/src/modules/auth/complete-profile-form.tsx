"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { authReturnParam, getSafeReturnUrl } from "@/shared/lib/auth-return-url";
import { StatusMessage } from "@/shared/ui/status-message";

import { AuthSubmitButton } from "./_auth-submit-button";
import { NameFields } from "./_name-fields";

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
      await api.customers.completeProfile({ firstName, lastName });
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
