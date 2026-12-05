"use client";

import type { SmsSendResultKind } from "@repo/schema/notifications/sms-template";

import { Button } from "@payloadcms/ui";
import { smsTemplateLabels } from "@repo/schema/notifications/sms-template";
import { useState } from "react";
import { match } from "ts-pattern";

import { toE164Mobile } from "@nexload-sdk/persian/mobile";

import { smsOperationsClient } from "./_sms-operations-client";

type SendState =
  | { kind: "error" }
  | { kind: "idle" }
  | { kind: "invalid-phone" }
  | { kind: "result"; result: SmsSendResultKind }
  | { kind: "sending" };

const resultText = {
  refused: "سرویس پیامک درخواست را رد کرد؛ نام قالب و کلید را بررسی کنید.",
  sent: "پیامک آزمایشی ارسال شد.",
  skipped: `ارسال انجام نشد: پیامک، رویداد «${smsTemplateLabels["admin-sms-failing"]}»، نام قالب یا کلید فعال نیست.`,
  uncertain: "وضعیت ارسال نامشخص است.",
  unreachable: "سرویس پیامک در دسترس نیست.",
} as const satisfies Record<SmsSendResultKind, string>;

function statusText(state: SendState): string {
  return match(state)
    .with({ kind: "idle", }, () => "")
    .with({ kind: "sending", }, () => "در حال ارسال…")
    .with({ kind: "invalid-phone", }, () => "شماره موبایل معتبر نیست.")
    .with({ kind: "error", }, () => "ارسال پیامک آزمایشی ناموفق بود.")
    .with({ kind: "result", }, ({ result, }) => resultText[result])
    .exhaustive();
}

/** Sends the admin-sms-failing template to one phone so the admin can check the provider settings. */
export const SmsTestSend = () => {
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<SendState>({ kind: "idle", });

  const send = async () => {
    const canonical = toE164Mobile(phone);

    if (canonical === null) {
      setState({ kind: "invalid-phone", });

      return;
    }
    setState({ kind: "sending", });
    try {
      const { result, } = await smsOperationsClient().sms.sendTest({ phone: canonical, });

      setState({ kind: "result", result, });
    } catch {
      // The CMS operation logs its own failure; the panel only shows the state.
      setState({ kind: "error", });
    }
  };

  return (
    <div className="field-type sms-test-send">
      <label className="field-label" htmlFor="sms-test-send-phone">شماره موبایل برای پیامک آزمایشی</label>
      <input
        autoComplete="off"
        dir="ltr"
        id="sms-test-send-phone"
        inputMode="tel"
        onChange={(event) => setPhone(event.target.value)}
        type="tel"
        value={phone}
      />
      <Button
        buttonStyle="secondary"
        disabled={state.kind === "sending"}
        onClick={() => void send()}
        size="small"
      >
        ارسال پیامک آزمایشی
      </Button>
      <p aria-live="polite">{statusText(state)}</p>
    </div>
  );
};
