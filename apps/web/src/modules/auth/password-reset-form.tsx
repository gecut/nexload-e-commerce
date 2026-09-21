"use client";

import { useState } from "react";

import { AuthField } from "./_auth-field";
import { AuthStatus } from "./_auth-status";
import { AuthSubmitButton } from "./_auth-submit-button";
import { PhoneField } from "./_phone-field";

import { api, readableApiError } from "@/shared/lib/api.client";

export function PasswordResetForm() {
  const [phone, setPhone] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setPending(true);

    try {
      if (!challengeToken) {
        const result = await api.auth.requestPasswordReset({ phone });
        setChallengeToken(result.challengeToken);
        setMessage("کد تأیید ارسال شد. کد و رمز جدید را وارد کنید.");
        setPending(false);
        return;
      }

      const result = await api.auth.resetPassword({ challengeToken, code, password, phone });
      window.location.assign(result.requiresProfileCompletion ? "/auth/complete-profile" : "/profile");
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  const canSubmit = challengeToken ? code.length === 6 && password.length >= 8 : true;

  return (
    <form className="grid gap-5" onSubmit={(event) => void submit(event)}>
      <PhoneField disabled={Boolean(challengeToken)} onChange={setPhone} value={phone} />
      {challengeToken ? (
        <>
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
            label="کد شش‌رقمی"
          />
          <AuthField
            inputProps={{
              autoComplete: "new-password",
              minLength: 8,
              onChange: (event) => setPassword(event.target.value),
              type: "password",
              value: password,
            }}
            isRequired
            label="رمز جدید"
          />
        </>
      ) : null}
      <AuthSubmitButton isDisabled={!canSubmit} isPending={pending} pendingLabel="در حال بررسی…">
        {challengeToken ? "ذخیره رمز جدید" : "دریافت کد تأیید"}
      </AuthSubmitButton>
      {message ? <AuthStatus tone={challengeToken ? "info" : "error"}>{message}</AuthStatus> : null}
    </form>
  );
}
