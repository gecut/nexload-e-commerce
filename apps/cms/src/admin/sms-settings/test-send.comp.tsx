"use client";

import { Button } from "@payloadcms/ui";
import { useState } from "react";
import { match } from "ts-pattern";

import { panelOperationsClient } from "@/shared/lib/panel-operations.adapter";
import { toE164Mobile } from "@nexload-sdk/persian/mobile";

type SendState =
  | { kind: "error" }
  | { kind: "idle" }
  | { kind: "invalid-phone" }
  | { kind: "result"; result: "invalid-receptor" | "queued" }
  | { kind: "sending" };

const resultText = {
  "invalid-receptor": "شماره موبایل معتبر نیست.",
  queued: "پیامک آزمایشی در صف ارسال است. نتیجه را در «پیامک‌ها» ببینید.",
} as const satisfies Record<"invalid-receptor" | "queued", string>;

function statusText(state: SendState): string {
  return match(state)
    .with({ kind: "idle", }, () => "")
    .with({ kind: "sending", }, () => "کمی صبر کنید…")
    .with({ kind: "invalid-phone", }, () => "شماره موبایل معتبر نیست.")
    .with({ kind: "error", }, () => "پیامک فرستاده نشد. تنظیمات سرویس پیامک را بررسی کنید.")
    .with({ kind: "result", }, ({ result, }) => resultText[result])
    .exhaustive();
}

/** Queues the admin-sms-failing template for one phone; the API sends it, so the admin can check the provider. */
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
      const { result, } = await panelOperationsClient().sms.sendTest({ phone: canonical, });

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
