"use client";

import { useAuth, useDocumentInfo } from "@payloadcms/ui";
import { useCallback } from "react";

import { panelOperationsClient } from "@/shared/lib/panel-operations.adapter";
import { isAdmin } from "@/shared/lib/principal.access";
import { PanelFrame } from "@/shared/ui/panel-frame.comp.client";
import { useStaffPanel } from "@/shared/ui/staff-panel.hook";

import { OrderPanelView } from "./_panel-view.comp";

type LoadedPanelProps = { orderId: number | string };

const LoadedPanel = ({ orderId }: LoadedPanelProps) => {
  const { user } = useAuth();
  const load = useCallback(() => panelOperationsClient().orders.getStaffView({ orderId }), [orderId]);
  const { blocked, busy, dismiss, refusal, retry, run, state } = useStaffPanel(load);

  return (
    <PanelFrame className="order-actions" refusal={refusal} retry={retry} state={state}>
      {(view) => (
        <OrderPanelView
          blocked={blocked}
          busy={busy}
          dismiss={dismiss}
          isAdmin={isAdmin(user)}
          refusal={refusal}
          run={run}
          view={view}
        />
      )}
    </PanelFrame>
  );
};

/** The staff panel at the top of the order form; the create form has no order yet, so it renders nothing. */
export const OrderActionsPanel = () => {
  const { id } = useDocumentInfo();

  if (id === undefined) return null;

  // Payload can go on to another order without a remount; its texts and refusals belong to that order alone.
  return <LoadedPanel key={id} orderId={id} />;
};
