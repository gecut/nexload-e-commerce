"use client";

import { Button, Card } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";

import type { StatusMessageState } from "@/shared/ui";

import { AccountStatusChip, AccountSurface } from "@/modules/account";
import { formatDate, formatNumber } from "@/shared/lib";
import { browserApi, readableApiError } from "@/shared/lib/client";
import {
  CodeText,
  Ltr,
  Money,
  PageHeader,
  StatusMessage,
} from "@/shared/ui";

import type { OrderDetail } from "./_api.types";

import { OrderBreakdown } from "./_breakdown.comp";
import { OrderCancelDialog } from "./_cancel-dialog.comp.client";
import { orderPaymentNote } from "./_payment-note.util";
import { RefundDestinationForm } from "./_refund-destination-form.comp.client";
import { RefundDestinationSaved } from "./_refund-destination-saved.comp.client";
import { RefundList } from "./_refund-list.comp";
import { OrderShipment } from "./_shipment.comp";
import { OrderStatusChip } from "./status-chip.comp";

export function OrderDetailPage({ initial }: { initial: OrderDetail }) {
  const [order, setOrder] = useState(initial);
  const orderId = initial.id;
  const [message, setMessage] = useState<StatusMessageState | null>(null);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [refundDestinationSaved, setRefundDestinationSaved] = useState(false);
  const paymentKey = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setOrder(await browserApi.orders.detail({ orderId }));
      setMessage(null);
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
    }
  }, [orderId]);

  async function pay() {
    setPending(true);
    setMessage(null);
    try {
      paymentKey.current ??= crypto.randomUUID();
      const attempt = await browserApi.payments.createAttempt({
        idempotencyKey: paymentKey.current,
        orderId: order.id,
      });
      window.location.assign(attempt.redirectUrl);
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
      setPending(false);
    }
  }

  async function cancel() {
    setPending(true);
    setMessage(null);
    try {
      await browserApi.orders.cancel({ orderId: order.id, reason });
      setReason("");
      setCancelOpen(false);
      await refresh();
      setMessage({
        text: "سفارش لغو شد و موجودی اقلام بازگردانده شد.",
        tone: "success",
      });
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-6">
      <Link
        className="type-body text-accent min-h-control-sm inline-flex items-center gap-2 font-semibold"
        href="/profile/orders"
      >
        <ArrowLeftIcon className="size-4 rotate-180" />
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
        <section>
          <h2 className="type-section-title">اقلام سفارش</h2>
          <ul className="mt-4 grid gap-3">
            {order.items.map((item) => (
              <li key={String(item.id)}>
                <AccountSurface>
                  <Card.Content className="grid gap-3 sm:grid-cols-[1fr_auto]">
                    <div>
                      <Link
                        className="hover:text-accent min-h-control-sm inline-flex items-center font-semibold"
                        href={`/shop/${item.productSnapshot.slug}`}
                      >
                        {item.productSnapshot.title}
                      </Link>
                      <p className="type-caption text-muted mt-1">
                        {item.productSnapshot.variantTitle} ·{" "}
                        <CodeText>{item.productSnapshot.sku}</CodeText>
                      </p>
                    </div>
                    <div className="sm:text-end">
                      <p className="font-semibold">
                        <Money amount={item.lineTotal} />
                      </p>
                      <p className="type-caption text-muted mt-1">
                        {formatNumber(item.quantity)} عدد، هر عدد{" "}
                        <Money amount={item.unitPrice} />
                      </p>
                    </div>
                    {item.pricingSnapshot.source === "tier" ? (
                      <AccountStatusChip status="success">
                        قیمت تعدادی اعمال شده
                      </AccountStatusChip>
                    ) : null}
                  </Card.Content>
                </AccountSurface>
              </li>
            ))}
          </ul>
        </section>
        <aside className="grid gap-4">
          <AccountSurface>
            <Card.Header>
              <Card.Title>خلاصه پرداخت</Card.Title>
            </Card.Header>
            <Card.Content>
              <OrderBreakdown order={order} />
            </Card.Content>
            <Card.Footer>
              {order.availableActions.includes("pay") ? (
                <Button
                  className="w-full"
                  isDisabled={pending}
                  onPress={() => void pay()}
                  variant="primary"
                >
                  {pending ? "در حال انتقال…" : "پرداخت سفارش"}
                </Button>
              ) : (
                <OrderPaymentNoteLine status={order.status} />
              )}
            </Card.Footer>
          </AccountSurface>
          <OrderShipment order={order} />
          <RefundList refunds={order.refunds} />
          {order.availableActions.includes("submit-refund-destination") ? (
            <RefundDestinationForm
              onSubmitted={async () => {
                setRefundDestinationSaved(true);
                await refresh();
              }}
              orderId={order.id}
              refunds={order.refunds}
            />
          ) : refundDestinationSaved ? (
            <RefundDestinationSaved />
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
                <Ltr>{order.address.phone}</Ltr> ·{" "}
                <Ltr>{order.address.postalCode}</Ltr>
              </p>
            </Card.Content>
          </AccountSurface>
          {order.availableActions.includes("cancel") ? (
            <Button
              className="w-full"
              onPress={() => setCancelOpen(true)}
              variant="danger"
            >
              لغو سفارش
            </Button>
          ) : null}
        </aside>
      </div>
      {message ? (
        <StatusMessage tone={message.tone}>{message.text}</StatusMessage>
      ) : null}
      <OrderCancelDialog
        isOpen={cancelOpen}
        isPending={pending}
        onConfirm={cancel}
        onOpenChange={setCancelOpen}
        onReasonChange={setReason}
        reason={reason}
      />
    </div>
  );
}

function OrderPaymentNoteLine({ status }: { status: OrderDetail["status"] }) {
  const note = orderPaymentNote(status);

  return (
    <div className="type-caption text-muted flex items-center gap-2">
      {note.paid ? (
        <CheckIcon className="text-success-soft-foreground size-5" />
      ) : null}
      {note.text}
    </div>
  );
}
