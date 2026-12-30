"use client";

import { useState } from "react";

import type { Notice } from "@/shared/lib";

import { readableApiError } from "@/shared/lib/client";
import { normalizeIranMobile } from "@nexload-sdk/persian/mobile";

import { type InquiryErrors, inquiryErrors, type InquiryValues } from "./_errors.util";

type InquiryFormOptions<Values> = {
  /** What the form holds after it was sent. */
  empty: Values;
  initial?: Values;
  send: (values: Values) => Promise<unknown>;
  sentText: string;
};

function withoutOuterSpaces<Values extends InquiryValues>(values: Values): Values {
  return Object.fromEntries(Object.entries(values).map(([field, value]) => [field, value.trim()])) as Values;
}

/** A form that a visitor sends to the staff of the shop: its values, the check of every field and the answer. */
export function useInquiryForm<Values extends InquiryValues>({
  empty,
  initial = empty,
  send,
  sentText,
}: InquiryFormOptions<Values>) {
  const [values, setValues] = useState(initial);
  const [isPending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [errors, setErrors] = useState<InquiryErrors>({});

  function set(field: keyof Values & keyof InquiryValues, value: string) {
    setErrors((current) => ({ ...current, [field]: undefined }));
    setValues((current) => ({ ...current, [field]: value }));
  }

  /**
   * Sends a complete form; otherwise every field that is wrong gets its error. The phone number stays as it was typed,
   * so one with a digit too many is refused: the shop calls this number back.
   */
  async function submit() {
    if (isPending) return;
    setNotice(null);
    const written = withoutOuterSpaces(values);
    const found = inquiryErrors(written);

    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setPending(true);
    try {
      // Every way to write the number reaches the shop as 09xxxxxxxxx.
      await send({ ...written, phone: normalizeIranMobile(written.phone) ?? written.phone });
      setValues(empty);
      setNotice({ text: sentText, tone: "success" });
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return { errors, isPending, notice, set, submit, values };
}
