"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import type { DownloadedFilePreview } from "./_file-preview.util";
import type { RunCustomOrderOperation } from "./_panel.types";

import { CustomOrderEvents } from "./_events.comp";
import { CustomOrderMoneySection } from "./_money-section.comp";
import { customOrderOperationsClient } from "./_operations.adapter";
import { CustomOrderPlacements, type ReplaceFilePayload } from "./_placements.comp";
import { CustomOrderTransitionActions } from "./_transition-actions.comp";
import { FabricNeedSection } from "./fabric-need.comp";
import { WorkshopPrintCard } from "./print-card.comp";

const statusLabels = {
  "awaiting-balance": "در انتظار تسویه حساب",
  "awaiting-deposit": "در انتظار پرداخت بیعانه",
  cancelled: "لغوشده",
  delivered: "تحویل‌شده",
  "deposit-paid": "بیعانه پرداخت‌شده",
  "design-review": "در حال بررسی طرح",
  expired: "منقضی‌شده",
  "in-production": "در حال تولید",
  "ready-to-ship": "آماده ارسال",
  shipped: "ارسال‌شده",
} as const satisfies Record<CustomOrderStaffView["order"]["status"], string>;

export type CustomOrderPanelViewProps = {
  busy: boolean;
  customOrderId: CustomOrderStaffView["order"]["id"];
  filePreviews: Record<string, DownloadedFilePreview>;
  onDownloadFile: (fileId: CustomOrderStaffView["files"][number]["id"]) => Promise<void>;
  refusal: string | null;
  run: RunCustomOrderOperation;
  view: CustomOrderStaffView;
};

/** Full staff view of a custom order: actions, fabric need, placements, money, events and print card. */
export const CustomOrderPanelView = ({
  busy,
  customOrderId,
  filePreviews,
  onDownloadFile,
  refusal,
  run,
  view,
}: CustomOrderPanelViewProps) => {
  const handleReplaceFile = async (payload: ReplaceFilePayload) => {
    await run(() => customOrderOperationsClient().customOrders.replaceFile({
      customOrderId,
      file: {
        contentBase64: payload.contentBase64,
        filename: payload.filename,
        placementCode: payload.placementCode,
      },
      fileId: payload.fileId,
      reason: payload.reason,
    }));
  };

  return (
    <div className="custom-order-actions__body" style={{ display: "grid", gap: "16px" }}>
      <div style={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: "12px", justifyContent: "space-between" }}>
        <div>
          <strong>وضعیت:</strong> {statusLabels[view.order.status]}
          {" — "}
          <strong>مشتری:</strong> {view.customer.fullName} (<bdi dir="ltr">{view.customer.phone}</bdi>)
        </div>
        <button className="btn btn--style-secondary btn--size-small" onClick={() => window.print()} type="button">
          چاپ کارت کارگاه
        </button>
      </div>

      <CustomOrderTransitionActions busy={busy} customOrderId={customOrderId} refusal={refusal} run={run} view={view} />

      <FabricNeedSection snapshot={view.configurationSnapshot} totalQuantity={view.order.totalQuantity} />

      <CustomOrderPlacements
        busy={busy}
        canReplaceFile={view.actions.includes("replace-file")}
        files={view.files}
        onDownloadFile={onDownloadFile}
        onReplaceFile={handleReplaceFile}
        placements={view.configurationSnapshot.placements}
      />

      <CustomOrderMoneySection busy={busy} customOrderId={customOrderId} run={run} view={view} />

      {view.notes ? (
        <div>
          <h4>یادداشت مشتری</h4>
          <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{view.notes}</p>
        </div>
      ) : null}

      <div>
        <h4>رویدادهای سفارش</h4>
        <CustomOrderEvents events={view.events} />
      </div>

      <WorkshopPrintCard filePreviews={filePreviews} view={view} />
    </div>
  );
};
