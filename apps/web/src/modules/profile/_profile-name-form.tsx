"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthField, AuthStatus, AuthSubmitButton } from "@/modules/auth";
import { api, readableApiError } from "@/shared/lib/api.client";

type ProfileNameFormProps = {
  currentName: string | null;
  onUpdated: (fullName: string) => void;
};

export function ProfileNameForm({ currentName, onUpdated }: ProfileNameFormProps) {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setPending(true);

    try {
      const result = await api.customers.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });

      onUpdated(result.fullName);
      setFirstName("");
      setLastName("");
      setSaved(true);
      router.refresh();
    } catch (cause) {
      setError(readableApiError(cause));
    } finally {
      setPending(false);
    }
  }

  const canSubmit = firstName.trim().length > 0 && lastName.trim().length > 0;

  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      {currentName ? <p className="text-sm leading-7 text-muted">نام فعلی: {currentName}</p> : null}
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

      <AuthSubmitButton isDisabled={!canSubmit} isPending={pending} pendingLabel="در حال ذخیره…">
        ذخیره نام
      </AuthSubmitButton>

      {error ? <AuthStatus>{error}</AuthStatus> : null}
      <div role="status">
        {saved ? <p className="text-sm font-bold text-success-soft-foreground">نام شما به‌روز شد.</p> : null}
      </div>
    </form>
  );
}
