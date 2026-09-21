"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

import { AuthField } from "./_auth-field";
import { AuthStatus } from "./_auth-status";
import { AuthSubmitButton } from "./_auth-submit-button";
import { otpSessionStorageKey, parseOtpSession } from "./_otp-session";

import { api, readableApiError } from "@/shared/lib/api.client";

export function OtpVerificationForm() {
  const storedSession = useSyncExternalStore(
    subscribeToOtpSession,
    readOtpSession,
    readOtpSessionServerSnapshot,
  );
  const otp = parseOtpSession(storedSession);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!otp) return;

    setMessage(null);
    setPending(true);

    try {
      const result = await api.auth.verifyOtp({ ...otp, code });
      sessionStorage.removeItem(otpSessionStorageKey);
      window.location.assign(result.isNewCustomer || result.requiresProfileCompletion ? "/auth/complete-profile" : "/profile");
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  if (!otp) {
    return (
      <Link className="flex min-h-12 items-center justify-center rounded-field bg-accent px-4 text-sm font-black text-accent-foreground transition-colors hover:bg-accent/90" href="/auth/login-otp">
        دریافت کد جدید
      </Link>
    );
  }

  return (
    <form className="grid gap-5" onSubmit={(event) => void submit(event)}>
      <AuthField
        inputProps={{
          autoComplete: "one-time-code",
          className: "text-center text-xl tracking-[0.35em]",
          dir: "ltr",
          inputMode: "numeric",
          maxLength: 6,
          onChange: (event) => setCode(event.target.value.replace(/\\D/gu, "")),
          pattern: "[0-9]{6}",
          value: code,
        }}
        isRequired
        label={`کد ارسال‌شده به ${otp.phone}`}
      />
      <AuthSubmitButton isDisabled={code.length !== 6} isPending={pending} pendingLabel="در حال بررسی…">
        تأیید و ورود
      </AuthSubmitButton>
      {message ? <AuthStatus>{message}</AuthStatus> : null}
    </form>
  );
}

function subscribeToOtpSession(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function readOtpSession() {
  return sessionStorage.getItem(otpSessionStorageKey);
}

function readOtpSessionServerSnapshot() {
  return null;
}
