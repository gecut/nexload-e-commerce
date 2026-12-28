import type { staffOrderViewSchema } from "@repo/contracts/cms";
import type { z } from "zod";

import { useEffect, useState } from "react";
import { match } from "ts-pattern";

import type { RunPanelCall } from "@/shared/ui/staff-panel.hook";

import { PanelButton } from "@/shared/ui/panel-button.comp";

import type { OrderToPrint } from "./_print-parts.comp";

import { Invoice } from "./_invoice.comp";
import { readOrderToPrint } from "./_operations.adapter";
import { PackingSlip } from "./_packing-slip.comp";

export type { OrderToPrint } from "./_print-parts.comp";

type StaffOrder = z.output<typeof staffOrderViewSchema>["order"];

type PaperKind = "invoice" | "packing-slip";

/** Whether anybody will pack the order. A closed one has no parcel. */
function hasParcel(status: StaffOrder["status"]): boolean {
  return match(status)
    .with("pending-payment", "paid", "processing", "shipped", "delivered", () => true)
    .with("cancelled", "expired", () => false)
    .exhaustive();
}

type PrintedOrderProps = { kind: PaperKind; order: OrderToPrint };

/** One paper of the order. It opens the print window of the browser once it stands on the page. */
export const PrintedOrder = ({ kind, order }: PrintedOrderProps) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      window.print();
    });

    return () => {
      clearTimeout(timer);
    };
  }, []);

  return match(kind)
    .with("invoice", () => <Invoice order={order} />)
    .with("packing-slip", () => <PackingSlip order={order} />)
    .exhaustive();
};

export type PrintOrderProps = {
  busy: boolean;
  order: Pick<StaffOrder, "id" | "status">;
  run: RunPanelCall;
};

/** The buttons for the two papers of an order, and the paper that was asked for last. */
export const PrintOrder = ({ busy, order: { id, status }, run }: PrintOrderProps) => {
  // It stays, unseen, until the next one: a phone may still draw its preview after `afterprint`, and would print an
  // empty page. The count makes the same paper a new one, so a second click prints again.
  const [paper, setPaper] = useState<{ count: number; kind: PaperKind; order: OrderToPrint } | null>(null);

  const print = (kind: PaperKind) => {
    void run(
      async () => {
        const order = await readOrderToPrint({ orderId: id });

        setPaper((last) => ({ count: (last?.count ?? 0) + 1, kind, order }));
      },
      { place: "print" },
    );
  };

  return (
    <>
      {hasParcel(status) && (
        <PanelButton
          disabled={busy}
          kind="quiet"
          onClick={() => {
            print("packing-slip");
          }}
        >
          چاپ برگه بسته‌بندی
        </PanelButton>
      )}
      <PanelButton
        disabled={busy}
        kind="quiet"
        onClick={() => {
          print("invoice");
        }}
      >
        چاپ فاکتور
      </PanelButton>
      {paper && <PrintedOrder key={paper.count} kind={paper.kind} order={paper.order} />}
    </>
  );
};
