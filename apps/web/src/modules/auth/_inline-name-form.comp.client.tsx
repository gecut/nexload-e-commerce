"use client";

import { useState } from "react";

import { browserApi, readableApiError } from "@/shared/lib/client";
import { StatusRegion } from "@/shared/ui";

import { NameFields } from "./name-fields.comp.client";
import { AuthSubmitButton } from "./submit-button.comp.client";

export type InlineNameFormProps = {
  /** Runs once the name is saved; the caller decides what comes next. */
  onSaved: () => void;
};

/** The profile name, asked in place after an inline sign-in for a new or incomplete profile. */
export function InlineNameForm({ onSaved }: InlineNameFormProps) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (firstName.trim().length === 0 || lastName.trim().length === 0) {
      setMessage("نام و نام خانوادگی را وارد کنید.");

      return;
    }

    setMessage(null);
    setPending(true);

    try {
      await browserApi.customers.completeProfile({ firstName, lastName });
      onSaved();
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  return (
    <form className="grid gap-5" onSubmit={(event) => void submit(event)}>
      <p className="type-body text-muted">
        نام و نام خانوادگی خود را وارد کنید تا سفارش به همین نام ثبت شود.
      </p>
      {/* The fields and their message share one block: an empty live region adds no gap. */}
      <div className="grid">
        <NameFields
          firstName={firstName}
          isDisabled={pending}
          lastName={lastName}
          onFirstNameChange={setFirstName}
          onLastNameChange={setLastName}
          size="lg"
        />
        <StatusRegion
          className={message ? "mt-3" : undefined}
          message={message ? { text: message, tone: "danger" } : null}
        />
      </div>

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
