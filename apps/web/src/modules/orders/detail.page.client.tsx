"use client";

import { Button, Card } from "@heroui/react";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { Printer } from "@solar-icons/react-perf/category/devices/Linear";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";
import { useState } from "react";

import { AccountSurface } from "@/modules/account";
import { formatDate, formatMobile } from "@/shared/lib";
import {
  CodeText,
  LinkButton,
  Ltr,
  PageHeader,
  StatusMessage,
} from "@/shared/ui";

import type { OrderDetail, ReturnOptions } from "./_api.types";
import type { OrderPaymentNote } from "./_payment-note.util";

import { OrderBreakdown } from "./_breakdown.comp";
import { OrderCancelDialog } from "./_cancel-dialog.comp.client";
import { OrderItems } from "./_items.comp";
import { OrderPayAction } from "./_pay-action.comp";
import { RefundDestinationForm } from "./_refund-destination-form.comp.client";
import { RefundDestinationSaved } from "./_refund-destination-saved.comp.client";
import { RefundList } from "./_refund-list.comp";
import { OrderReturnsSection } from "./_returns-section.comp.client";
import { OrderShipment } from "./_shipment.comp";
import { useOrderDetail } from "./detail.feature.client";
import { OrderStatusChip } from "./status-chip.comp";

export type OrderDetailPageProps = {
  initial: OrderDetail;
  returnOptions: null | ReturnOptions;
};

export function OrderDetailPage({
  initial,
  returnOptions,
}: OrderDetailPageProps) {
  const { can, cancel, isPending, notice, order, pay, refresh, refundDestination } = useOrderDetail(initial);
  const [cancelOpen, setCancelOpen] = useState(false);

  async function confirmCancel() {
    if (await cancel.run()) setCancelOpen(false);
  }

  return (
    <div className="grid gap-6">
      <Link
        className="type-body text-accent min-h-control-sm inline-flex items-center gap-2 font-semibold"
        href="/profile/orders"
      >
        <ArrowLeft className="size-4 rotate-180" />
        بازگشت به سفارش‌ها
      </Link>
      <PageHeader
        actions={<OrderStatusChip status={order.status} />}
        description={
          <>
            شماره سفارش <CodeText>{order.number}</CodeText> ·{" "}
            {formatDate(order.createdAt)}
          </>
        }
        title="جزئیات سفارش"
      />
      <div className="grid items-start gap-5 xl:grid-cols-[1.25fr_.75fr]">
        <div className="grid gap-8">
          <OrderItems items={order.items} />
          <OrderReturnsSection
            initialOptions={returnOptions}
            order={order}
            refreshOrder={refresh}
          />
        </div>
        <aside className="grid gap-4">
          <AccountSurface>
            <Card.Header>
              <Card.Title>خلاصه پرداخت</Card.Title>
            </Card.Header>
            <Card.Content>
              <OrderBreakdown order={order} />
            </Card.Content>
            <Card.Footer className="flex-col items-stretch gap-4">
              {can.pay ? (
                <OrderPayAction
                  error={pay.error}
                  isPending={isPending}
                  onPay={() => void pay.run()}
                />
              ) : null}
              {pay.note ? <OrderPaymentNoteLine note={pay.note} /> : null}
              {can.openReceipt ? (
                <LinkButton
                  className="w-full"
                  href={`/profile/orders/${order.id}/receipt`}
                  variant="secondary"
                >
                  <Printer aria-hidden="true" className="size-5" />
                  چاپ فاکتور
                </LinkButton>
              ) : null}
            </Card.Footer>
          </AccountSurface>
          <OrderShipment order={order} />
          <RefundList refunds={order.refunds} />
          {can.submitRefundDestination ? (
            <RefundDestinationForm
              onSubmitted={refundDestination.saved}
              orderId={order.id}
              refunds={order.refunds}
            />
          ) : refundDestination.confirmation ? (
            <RefundDestinationSaved {...refundDestination.confirmation} />
          ) : null}
          <AccountSurface>
            <Card.Header>
              <Card.Title>نشانی تحویل</Card.Title>
            </Card.Header>
            <Card.Content>
              <p className="font-semibold">{order.address.receiverName}</p>
              <p className="type-body text-muted mt-2">
                {order.address.province}، {order.address.city}،{" "}
                {order.address.fullAddress}
              </p>
              <p className="type-caption text-muted mt-2">
                <Ltr>{formatMobile(order.address.phone)}</Ltr> ·{" "}
                <Ltr>{order.address.postalCode}</Ltr>
              </p>
            </Card.Content>
          </AccountSurface>
          {can.cancel ? (
            <Button
              className="w-full"
              onPress={() => {
                cancel.start();
                setCancelOpen(true);
              }}
              variant="danger"
            >
              لغو سفارش
            </Button>
          ) : null}
        </aside>
      </div>
      {notice ? (
        <StatusMessage tone={notice.tone}>{notice.text}</StatusMessage>
      ) : null}
      <OrderCancelDialog
        canConfirm={cancel.canRun}
        error={cancel.error}
        explanation={cancel.explanation}
        isOpen={cancelOpen}
        isPending={isPending}
        onConfirm={confirmCancel}
        onOpenChange={setCancelOpen}
        onReasonChange={cancel.setReason}
        reason={cancel.reason}
        refusal={cancel.refusal}
      />
    </div>
  );
}

function OrderPaymentNoteLine({ note }: { note: OrderPaymentNote }) {
  return (
    <div className="type-caption text-muted flex items-center gap-2">
      {note.paid ? (
        <CheckCircle className="text-success-soft-foreground size-5" />
      ) : null}
      {note.text}
    </div>
  );
}
