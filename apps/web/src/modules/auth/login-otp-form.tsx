"use client";

import { useState } from "react";

import { AuthStatus } from "./_auth-status";
import { AuthSubmitButton } from "./_auth-submit-button";
import { otpSessionStorageKey } from "./_otp-session";
import { PhoneField } from "./_phone-field";

import { api, readableApiError } from "@/shared/lib/api.client";

export function LoginOtpForm() {
  const [phone, setPhone] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setPending(true);

    try {
      const result = await api.auth.requestOtp({ phone });
      sessionStorage.setItem(otpSessionStorageKey, JSON.stringify({ challengeToken: result.challengeToken, phone }));
      window.location.assign("/auth/verify");
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  return (
    <form className="grid gap-5" onSubmit={(event) => void submit(event)}>
      <PhoneField onChange={setPhone} value={phone} />
      <AuthSubmitButton isPending={pending} pendingLabel="در حال ارسال…">دریافت کد</AuthSubmitButton>
      {message ? <AuthStatus>{message}</AuthStatus> : null}
    </form>
  );
}
