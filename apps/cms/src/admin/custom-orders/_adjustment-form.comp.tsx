"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { useState } from "react";

import { toEnglishDigits } from "@nexload-sdk/persian/digits";

import type { RunCustomOrderOperation } from "./_panel.types";

import { customOrderOperationsClient } from "./_operations.adapter";

function parseAdjustmentAmount(raw: string): number | null {
  const normalized = toEnglishDigits(raw.trim()).replaceAll(",", "");

  if (!/^-?\d+$/.test(normalized)) return null;
  const parsed = Number(normalized);

  if (!Number.isSafeInteger(parsed) || parsed === 0) return null;

  return parsed;
}

export type CustomOrderAdjustmentFormProps = {
  busy: boolean;
  customOrderId: CustomOrderStaffView["order"]["id"];
  run: RunCustomOrderOperation;
};

/** The admin form that adds a signed price adjustment with a required reason. */
export const CustomOrderAdjustmentForm = ({ busy, customOrderId, run }: CustomOrderAdjustmentFormProps) => {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const parsed = parseAdjustmentAmount(amount);

    if (parsed === null) {
      setError("مبلغ تعدیل باید عدد صحیح غیرصفر (به تومان) باشد.");

      return;
    }
    if (reason.trim() === "") {
      setError("دلیل تعدیل الزامی است.");

      return;
    }
    setError(null);
    void run(async () => {
      await customOrderOperationsClient().customOrders.addAdjustment({ amount: parsed, customOrderId, reason: reason.trim(), });
      setAmount("");
      setReason("");
    });
  };

  return (
    <div style={{ border: "1px solid var(--theme-border-color)", borderRadius: "6px", display: "grid", gap: "6px", marginTop: "6px", padding: "10px" }}>
      <label htmlFor="custom-order-adjustment-amount">مبلغ تعدیل (تومان، مثبت یا منفی)</label>
      <input
        autoComplete="off"
        dir="ltr"
        id="custom-order-adjustment-amount"
        onChange={(event) => setAmount(event.target.value)}
        placeholder="-50000"
        value={amount}
      />
      <label htmlFor="custom-order-adjustment-reason">دلیل تعدیل (الزامی)</label>
      <input
        autoComplete="off"
        id="custom-order-adjustment-reason"
        maxLength={500}
        onChange={(event) => setReason(event.target.value)}
        value={reason}
      />
      {error ? <p role="alert">{error}</p> : null}
      <div>
        <button className="btn btn--style-secondary btn--size-small" disabled={busy} onClick={submit} type="button">
          ثبت تعدیل
        </button>
      </div>
    </div>
  );
};
