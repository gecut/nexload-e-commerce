"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthSubmitButton, NameFields } from "@/modules/auth";
import { api, readableApiError } from "@/shared/lib/api.client";
import { StatusMessage } from "@/shared/ui/status-message";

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
      {currentName ? <p className="type-body text-muted">نام فعلی: {currentName}</p> : null}
      <NameFields
        firstName={firstName}
        isDisabled={pending}
        lastName={lastName}
        onFirstNameChange={setFirstName}
        onLastNameChange={setLastName}
      />

      <AuthSubmitButton isDisabled={!canSubmit} isPending={pending} pendingLabel="در حال ذخیره…">
        ذخیره نام
      </AuthSubmitButton>

      {error ? <StatusMessage tone="danger">{error}</StatusMessage> : null}
      <div role="status">
        {saved ? <p className="type-body font-semibold text-success-soft-foreground">نام شما به‌روز شد.</p> : null}
      </div>
    </form>
  );
}
