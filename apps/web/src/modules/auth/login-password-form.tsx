"use client";

import Link from "next/link";
import { useState } from "react";

import { AuthField } from "./_auth-field";
import { AuthStatus } from "./_auth-status";
import { AuthSubmitButton } from "./_auth-submit-button";
import { PhoneField } from "./_phone-field";

import { api, readableApiError } from "@/shared/lib/api.client";

export function LoginPasswordForm() {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setPending(true);

    try {
      const result = await api.auth.loginWithPassword({ password, phone });
      window.location.assign(result.requiresProfileCompletion ? "/auth/complete-profile" : "/profile");
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  return (
    <form className="grid gap-5" onSubmit={(event) => void submit(event)}>
      <PhoneField onChange={setPhone} value={phone} />
      <AuthField
        inputProps={{
          autoComplete: "current-password",
          minLength: 8,
          onChange: (event) => setPassword(event.target.value),
          type: "password",
          value: password,
        }}
        isRequired
        label="رمز عبور"
      />
      <AuthSubmitButton isPending={pending} pendingLabel="در حال ورود…">ورود</AuthSubmitButton>
      {message ? <AuthStatus>{message}</AuthStatus> : null}
      <Link className="text-center text-sm font-bold text-accent hover:underline" href="/auth/reset-password">
        رمز عبور را فراموش کرده‌ام
      </Link>
    </form>
  );
}
