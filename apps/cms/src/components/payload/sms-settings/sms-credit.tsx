"use client";

import { Button } from "@payloadcms/ui";
import { useEffect, useState } from "react";
import { match } from "ts-pattern";

import { formatNumber } from "@nexload-sdk/persian/digits";

import { smsOperationsClient } from "./_sms-operations-client";

type CreditState = { credit: number; kind: "known" } | { kind: "loading" } | { kind: "unknown" };

function creditText(state: CreditState): string {
  return match(state)
    .with({ kind: "loading", }, () => "در حال دریافت…")
    .with({ kind: "unknown", }, () => "نامشخص")
    .with({ kind: "known", }, ({ credit, }) => `${formatNumber(credit)} ریال`)
    .exhaustive();
}

async function readCredit(): Promise<CreditState> {
  try {
    const { credit, } = await smsOperationsClient().sms.getCredit({});

    return credit === null ? { kind: "unknown", } : { credit, kind: "known", };
  } catch {
    // The CMS operation logs its own failure; the panel only shows the state.
    return { kind: "unknown", };
  }
}

/** Read-only remaining provider credit, fetched on open and on refresh. */
export const SmsCredit = () => {
  const [state, setState] = useState<CreditState>({ kind: "loading", });

  useEffect(() => {
    let active = true;

    void readCredit().then((next) => {
      if (active) setState(next);
    });

    return () => {
      active = false;
    };
  }, []);

  const refresh = () => {
    setState({ kind: "loading", });
    void readCredit().then(setState);
  };

  return (
    <div className="field-type sms-credit">
      <p>
        اعتبار باقی‌مانده:
        {" "}
        <output>{creditText(state)}</output>
      </p>
      <Button
        buttonStyle="secondary"
        disabled={state.kind === "loading"}
        onClick={refresh}
        size="small"
      >
        به‌روزرسانی اعتبار
      </Button>
    </div>
  );
};
