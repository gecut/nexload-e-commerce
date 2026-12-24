"use client";

import type { staffOrderActions, staffOrderViewSchema } from "@repo/contracts/cms";
import type { z } from "zod";

import { Button, useDocumentInfo } from "@payloadcms/ui";
import { useCallback, useEffect, useState } from "react";
import { match } from "ts-pattern";

import { isCMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { OrderActionsEvents } from "./_events.comp";
import { orderOperationsClient } from "./_operations.adapter";
import { type RunOrderOperation } from "./_pending-refund-forms.comp";
import { RefundList } from "./_refund-list.comp";

type StaffOrderView = z.output<typeof staffOrderViewSchema>;
type StaffOrderAction = (typeof staffOrderActions)[number];
/** The actions this panel has a button for; it has no form to correct a tracking code. */
type PanelAction = Exclude<StaffOrderAction, "set-tracking-code">;
type OrderId = string | number;

type ViewState = { kind: "failed" } | { kind: "loading" } | { kind: "ready"; view: StaffOrderView };

const actionLabels = {
  cancel: "لغو سفارش",
  delivered: "ثبت تحویل",
  processing: "شروع آماده‌سازی",
  shipped: "ثبت ارسال",
} as const satisfies Record<PanelAction, string>;

async function readView(orderId: OrderId): Promise<ViewState> {
  try {
    return { kind: "ready", view: await orderOperationsClient().orders.getStaffView({ orderId, }), };
  } catch {
    // No admin-side logger exists: `@repo/observability` logs on the server only and the CMS ships no
    // browser log transport. The CMS operation logs its own failure there; the panel only shows the state.
    return { kind: "failed", };
  }
}

/** The declared Persian message of a refused operation, or a generic one. */
function refusalMessage(error: unknown): string {
  return isCMSOperationError(error) ? error.message : "انجام عملیات ناموفق بود.";
}

function callAction(
  orderId: OrderId,
  action: PanelAction,
  form: { reason: string; trackingCode: string },
): Promise<unknown> {
  const orders = orderOperationsClient().orders;
  const trackingCode = form.trackingCode.trim();

  return match(action)
    .with("processing", "delivered", (status) => orders.transition({ orderId, status, }))
    .with("shipped", () => orders.transition({
      orderId,
      status: "shipped",
      ...(trackingCode === "" ? {} : { trackingCode, }),
    }))
    .with("cancel", () => orders.cancelByStaff({ orderId, reason: form.reason, }))
    .exhaustive();
}

type ReadyPanelProps = { orderId: OrderId; reload: () => Promise<void>; view: StaffOrderView };

/** The actions, events and refunds of a loaded view; every button calls an operation and reloads the view. */
const ReadyPanel = ({ orderId, reload, view, }: ReadyPanelProps) => {
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [trackingCode, setTrackingCode] = useState("");
  const [reason, setReason] = useState("");

  const actions = view.actions.filter((action) => action !== "set-tracking-code");

  const run: RunOrderOperation = async (call) => {
    setBusy(true);
    setRefusal(null);
    try {
      await call();
    } catch (error) {
      setRefusal(refusalMessage(error));
    }
    await reload();
    setBusy(false);
  };

  return (
    <>
      <div className="order-actions__buttons">
        {actions.length === 0 ? <p>اقدامی برای این سفارش در دسترس نیست.</p> : null}
        {actions.map((action) => (
          <div className="order-actions__action" key={action}>
            {action === "shipped" && view.trackingRequired ? (
              <>
                <label htmlFor="order-actions-tracking-code">کد رهگیری مرسوله</label>
                <input
                  autoComplete="off"
                  dir="ltr"
                  id="order-actions-tracking-code"
                  onChange={(event) => setTrackingCode(event.target.value)}
                  value={trackingCode}
                />
              </>
            ) : null}
            {action === "cancel" ? (
              <>
                <label htmlFor="order-actions-cancel-reason">دلیل لغو</label>
                <input
                  autoComplete="off"
                  id="order-actions-cancel-reason"
                  onChange={(event) => setReason(event.target.value)}
                  value={reason}
                />
              </>
            ) : null}
            <Button
              buttonStyle={action === "cancel" ? "secondary" : "primary"}
              disabled={busy}
              onClick={() => void run(() => callAction(orderId, action, { reason, trackingCode, }))}
              size="small"
            >
              {actionLabels[action]}
            </Button>
          </div>
        ))}
        {refusal ? <p role="alert">{refusal}</p> : null}
      </div>
      <h4>رویدادهای سفارش</h4>
      <OrderActionsEvents events={view.events} />
      {view.refunds.length > 0 ? <h4>بازپرداخت‌ها</h4> : null}
      <RefundList busy={busy} refunds={view.refunds} run={run} />
    </>
  );
};

type LoadedPanelProps = { orderId: OrderId };

const LoadedPanel = ({ orderId, }: LoadedPanelProps) => {
  const [state, setState] = useState<ViewState>({ kind: "loading", });

  useEffect(() => {
    let active = true;

    void readView(orderId).then((next) => {
      if (active) setState(next);
    });

    return () => {
      active = false;
    };
  }, [orderId]);

  const reload = useCallback(async () => {
    setState(await readView(orderId));
  }, [orderId]);

  return (
    <div className="field-type order-actions">
      <h3>عملیات سفارش</h3>
      {match(state)
        .with({ kind: "loading", }, () => <p>در حال دریافت…</p>)
        .with({ kind: "failed", }, () => <p role="alert">دریافت وضعیت سفارش ناموفق بود.</p>)
        .with({ kind: "ready", }, ({ view, }) => <ReadyPanel orderId={orderId} reload={reload} view={view} />)
        .exhaustive()}
    </div>
  );
};

/** The staff panel at the top of the order form; the create form has no order yet, so it renders nothing. */
export const OrderActionsPanel = () => {
  const { id, } = useDocumentInfo();

  if (id === undefined) return null;

  return <LoadedPanel orderId={id} />;
};
