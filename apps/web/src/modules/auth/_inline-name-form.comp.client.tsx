"use client";

import { StatusRegion, useReturnedFocus } from "@/shared/ui";

import type { NewCustomerName } from "./_new-customer-name.feature.client";

import { NameFields } from "./name-fields.comp.client";
import { AuthSubmitButton } from "./submit-button.comp.client";

export type InlineNameFormProps = {
  /** The name from `useInlineSignIn`, which goes on once it is saved. */
  name: NewCustomerName;
};

/** The profile name, asked in place after an inline sign-in for a new or incomplete profile. */
export function InlineNameForm({ name }: InlineNameFormProps) {
  const { firstName, isPending, lastName, notice, save, setFirstName, setLastName } = name;

  const form = useReturnedFocus<HTMLFormElement>(isPending);

  return (
    <form
      className="grid gap-5"
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <p className="type-body text-muted">
        نام شما روی سفارش‌ها و فاکتورها می‌آید.
      </p>
      {/* The fields and their message share one block: an empty live region adds no gap. */}
      <div className="grid">
        <NameFields
          firstName={firstName}
          isDisabled={isPending}
          lastName={lastName}
          onFirstNameChange={setFirstName}
          onLastNameChange={setLastName}
          size="lg"
        />
        <StatusRegion
          className={notice ? "mt-3" : undefined}
          message={notice}
        />
      </div>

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
