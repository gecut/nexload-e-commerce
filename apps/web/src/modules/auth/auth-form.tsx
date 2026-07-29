"use client";

import { useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";

export function AuthForm() {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function requestCode() {
    setPending(true);
    setMessage(null);
    try {
      const result = await api.auth.requestOtp({ phone });
      setChallengeToken(result.challengeToken);
      setMessage("کد یک‌بارمصرف ارسال شد.");
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  async function verifyCode() {
    if (!challengeToken) return;
    setPending(true);
    setMessage(null);
    try {
      await api.auth.verifyOtp({ challengeToken, code, phone });
      window.location.assign("/profile");
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <label className="block space-y-2">
        <span className="text-sm font-medium">شماره موبایل</span>
        <input
          autoComplete="tel"
          className="w-full rounded-xl border px-4 py-3"
          dir="ltr"
          inputMode="tel"
          onChange={(event) => setPhone(event.target.value)}
          placeholder="09123456789"
          value={phone}
        />
      </label>
      {challengeToken ? (
        <label className="block space-y-2">
          <span className="text-sm font-medium">کد شش‌رقمی</span>
          <input
            autoComplete="one-time-code"
            className="w-full rounded-xl border px-4 py-3"
            dir="ltr"
            inputMode="numeric"
            maxLength={6}
            onChange={(event) => setCode(event.target.value)}
            value={code}
          />
        </label>
      ) : null}
      <button
        className="w-full rounded-xl bg-zinc-900 px-5 py-3 text-white disabled:opacity-50"
        disabled={pending || (challengeToken ? code.length !== 6 : phone.length < 10)}
        onClick={() => void (challengeToken ? verifyCode() : requestCode())}
        type="button"
      >
        {pending ? "در حال بررسی…" : challengeToken ? "تأیید و ورود" : "دریافت کد"}
      </button>
      {message ? <p aria-live="polite" className="text-sm text-zinc-600">{message}</p> : null}
    </div>
  );
}
