"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { StatusMessageState } from "@/shared/ui";

import { AuthSubmitButton, NameFields } from "@/modules/auth";
import { browserApi, readableApiError } from "@/shared/lib/client";
import { StatusRegion } from "@/shared/ui";

type ProfileNameFormProps = {
  currentName: string | null;
  onUpdated: (fullName: string) => void;
};

export function ProfileNameForm({
  currentName,
  onUpdated,
}: ProfileNameFormProps) {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<StatusMessageState | null>(null);

  const canSubmit = firstName.trim().length > 0 && lastName.trim().length > 0;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) {
      setMessage({ text: "نام و نام خانوادگی را وارد کنید.", tone: "danger" });

      return;
    }

    setMessage(null);
    setPending(true);

    try {
      const result = await browserApi.customers.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });

      onUpdated(result.fullName);
      setFirstName("");
      setLastName("");
      setMessage({ text: "نام شما به‌روز شد.", tone: "success" });
      router.refresh();
    } catch (cause) {
      setMessage({ text: readableApiError(cause), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      {currentName ? (
        <p className="type-body text-muted">نام فعلی: {currentName}</p>
      ) : null}
      <NameFields
        firstName={firstName}
        isDisabled={pending}
        lastName={lastName}
        onFirstNameChange={setFirstName}
        onLastNameChange={setLastName}
      />

      <AuthSubmitButton isPending={pending} pendingLabel="در حال ذخیره…">
        ذخیره نام
      </AuthSubmitButton>

      <StatusRegion message={message} />
    </form>
  );
}
