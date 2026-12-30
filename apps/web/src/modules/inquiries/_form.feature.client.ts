"use client";

import { useState } from "react";

import type { Notice } from "@/shared/lib";

import { readableApiError } from "@/shared/lib/client";
import { MOBILE_ERROR_MESSAGES_FA, validateIranMobile } from "@nexload-sdk/persian/mobile";

type InquiryFormOptions<Values> = {
  /** What the form holds after it was sent. */
  empty: Values;
  initial?: Values;
  send: (values: Values) => Promise<unknown>;
  sentText: string;
};

/** A form that a visitor sends to the staff of the shop: its values, the check of the phone number and the answer. */
export function useInquiryForm<Values extends Record<string, string> & { phone: string }>({
  empty,
  initial = empty,
  send,
  sentText,
}: InquiryFormOptions<Values>) {
  const [values, setValues] = useState(initial);
  const [isPending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [phoneError, setPhoneError] = useState<string>();

  function set(field: keyof Values, value: string) {
    if (field === "phone") setPhoneError(undefined);
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit() {
    setNotice(null);

    // The SDK's mobile rule (Persian digits, +98, 0098 and 9xxxxxxxxx are accepted).
    const mobile = validateIranMobile(values.phone);

    if (!mobile.ok) {
      setPhoneError(MOBILE_ERROR_MESSAGES_FA[mobile.reason]);

      return;
    }

    setPhoneError(undefined);
    setPending(true);
    try {
      await send({ ...values, phone: mobile.value });
      setValues(empty);
      setNotice({ text: sentText, tone: "success" });
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return { isPending, notice, phoneError, set, submit, values };
}
