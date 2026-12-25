"use client";

import { Button } from "@payloadcms/ui";
import { useEffect, useState } from "react";
import { match } from "ts-pattern";

import { panelOperationsClient } from "@/shared/lib/panel-operations.adapter";
import { formatJalali } from "@nexload-sdk/persian/date";
import { formatNumber } from "@nexload-sdk/persian/digits";

type CreditState =
  | { credit: number; kind: "known"; readAt: string | null }
  | { kind: "loading" }
  | { kind: "unknown"; readAt: string | null };

function creditText(state: CreditState): string {
  return match(state)
    .with({ kind: "loading", }, () => "در حال دریافت…")
    .with({ kind: "unknown", }, () => "نامشخص")
    .with({ kind: "known", }, ({ credit, }) => `${formatNumber(credit)} ریال`)
    .exhaustive();
}

async function readCredit(): Promise<CreditState> {
  try {
    const { credit, readAt, } = await panelOperationsClient().sms.getCredit({});

    return credit === null ? { kind: "unknown", readAt, } : { credit, kind: "known", readAt, };
  } catch {
    // The CMS operation logs its own failure; the panel only shows the state.
    return { kind: "unknown", readAt: null, };
  }
}

function readAtText(state: CreditState): string | null {
  if (state.kind === "loading" || state.readAt === null) return null;

  return formatJalali(state.readAt, { format: "short", time: "short", timeZone: "Asia/Tehran", });
}

/** Read-only provider credit snapshot that apps/api stores every 15 minutes, fetched on open and on reload. */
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
      {readAtText(state) !== null && (
        <p>
          آخرین به‌روزرسانی:
          {" "}
          <output>{readAtText(state)}</output>
        </p>
      )}
      <Button
        buttonStyle="secondary"
        disabled={state.kind === "loading"}
        onClick={refresh}
        size="small"
      >
        بارگذاری دوباره
      </Button>
    </div>
  );
};
