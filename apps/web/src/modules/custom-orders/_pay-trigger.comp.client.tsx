"use client";

import type { CustomOrderDetail, CustomOrderPaymentPurpose } from "@repo/contracts/custom-orders";
import type { ReactNode } from "react";

import { Button } from "@heroui/react";
import { useRef, useState } from "react";

import { browserApi, readableApiError } from "@/shared/lib/client";
import { Money, StatusMessage } from "@/shared/ui";

export type CustomOrderPayTriggerProps = {
  amount: number;
  amountLabel: string;
  buttonLabel: string;
  children: ReactNode;
  orderId: CustomOrderDetail["id"];
  purpose: CustomOrderPaymentPurpose;
};

/** The payment request: not sent, sent and waiting for the gateway redirect, or refused with its message. */
type PayState = { message: string; status: "refused" } | { status: "idle" } | { status: "pending" };

type PayButtonProps = {
  className?: string;
  label: string;
  onPress: () => void;
  pending: boolean;
};

function PayButton({ className, label, onPress, pending }: PayButtonProps) {
  return (
    <Button
      className={`min-h-control-lg font-semibold ${className ?? ""}`}
      isDisabled={pending}
      isPending={pending}
      onPress={onPress}
      size="lg"
      variant="primary"
    >
      {label}
    </Button>
  );
}

/** Client leaf owning the deposit/balance payment trigger, desktop button, and mobile sticky bar. */
export function CustomOrderPayTrigger({
  amount,
  amountLabel,
  buttonLabel,
  children,
  orderId,
  purpose,
}: CustomOrderPayTriggerProps) {
  const [payState, setPayState] = useState<PayState>({ status: "idle" });
  const pending = payState.status === "pending";
  const paymentKey = useRef<{ key: string; purpose: CustomOrderPaymentPurpose } | null>(null);

  async function pay() {
    setPayState({ status: "pending" });
    try {
      if (paymentKey.current?.purpose !== purpose) {
        paymentKey.current = { key: crypto.randomUUID(), purpose };
      }
      const attempt = await browserApi.payments.createAttempt({
        customOrderId: orderId,
        idempotencyKey: paymentKey.current.key,
        purpose,
        targetType: "custom-order",
      });

      window.location.assign(attempt.redirectUrl);
    } catch (error) {
      setPayState({ message: readableApiError(error), status: "refused" });
    }
  }

  return (
    <>
      <section className="bg-surface-secondary/60 rounded-surface p-6">
        {children}
        <div className="mt-5">
          <PayButton className="w-full" label={buttonLabel} onPress={() => void pay()} pending={pending} />
        </div>
        {payState.status === "refused" ? (
          <StatusMessage className="mt-4" tone="danger">
            {payState.message}
          </StatusMessage>
        ) : null}
      </section>
      {/* flat-exception: floating layer. The bar floats over the page, so it takes shadow-overlay and no edge line. */}
      <div
        className="z-sticky-bar bg-surface shadow-overlay purchase-bar-safe-padding fixed inset-x-0 bottom-0 flex items-center justify-between gap-3 px-4 pt-3 sm:px-6 lg:hidden"
        data-mobile-purchase-bar=""
      >
        <div className="grid min-w-0 gap-0.5">
          <span className="type-caption text-muted">{amountLabel}</span>
          <span className="type-body text-accent font-extrabold tabular-nums">
            <Money amount={amount} />
          </span>
        </div>
        <div className="shrink-0">
          <PayButton label={buttonLabel} onPress={() => void pay()} pending={pending} />
        </div>
      </div>
    </>
  );
}
