"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { AuthField } from "./_auth-field";
import { getSafeReturnUrl } from "./_auth-return-url";
import { AuthStatus } from "./_auth-status";
import { AuthSubmitButton } from "./_auth-submit-button";

import { api, readableApiError } from "@/shared/lib/api.client";

export function CompleteProfileForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = getSafeReturnUrl(searchParams.get("return"));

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
      <div className="grid gap-4 sm:grid-cols-2">
        <AuthField
          inputProps={{
            autoComplete: "given-name",
            maxLength: 100,
            onChange: (event) => setFirstName(event.target.value),
            placeholder: "مثال: علی",
            value: firstName,
          }}
          isDisabled={pending}
          isRequired
          label="نام"
        />
        <AuthField
          inputProps={{
            autoComplete: "family-name",
            maxLength: 100,
            onChange: (event) => setLastName(event.target.value),
            placeholder: "مثال: محمدی",
            value: lastName,
          }}
          isDisabled={pending}
          isRequired
          label="نام خانوادگی"
        />
      </div>

      <AuthSubmitButton
        isDisabled={!canSubmit}
        isPending={pending}
        pendingLabel="در حال ذخیره اطلاعات…"
      >
        تکمیل حساب و ورود به فروشگاه
      </AuthSubmitButton>

      {message ? <AuthStatus>{message}</AuthStatus> : null}
    </form>
  );
}
