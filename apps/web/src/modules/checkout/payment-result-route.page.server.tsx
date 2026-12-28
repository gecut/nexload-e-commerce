import type { Metadata } from "next";

import {
  CheckCircle,
  CloseCircle,
  DangerTriangle,
} from "@solar-icons/react-perf/category/ui/Linear";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { match } from "ts-pattern";

import { loadCustomOrder } from "@/modules/custom-orders/server";
import { hasSessionCookie, parseOrderId } from "@/shared/lib";
import { clientEnv, getSession, logWebWarn } from "@/shared/lib/server";
import { LinkButton, RouteLoading } from "@/shared/ui";

import { PurchaseEvent } from "./_purchase-event.comp.client";
import { paymentResultCopy, purchasedOrderId, readPaymentResult } from "./payment-result.util";

export const paymentResultRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  title: "نتیجه پرداخت",
};

type LoadCustomOrderNumber = (customOrderId: number) => Promise<string | null>;

type PaymentResultPageProps = {
  loadCustomOrderNumber?: LoadCustomOrderNumber;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** The number of the signed-in customer's custom order; `null` when signed out or not found. */
async function loadCustomOrderNumberFromSession(customOrderId: number): Promise<string | null> {
  if ((await getSession()) === null) return null;

  return (await loadCustomOrder(customOrderId))?.number ?? null;
}

/**
 * The number only names the order in the copy, so any failure falls back to the copy without it: the success
 * page never errors because of it. The failure is handled here, so it is logged here, once.
 */
async function customOrderNumberOrNull(
  load: LoadCustomOrderNumber,
  customOrderId: number,
): Promise<string | null> {
  const startedAt = performance.now();

  try {
    return await load(customOrderId);
  } catch (error) {
    logWebWarn(
      {
        component: "checkout",
        customOrderId,
        durationMs: Math.round(performance.now() - startedAt),
        event: "custom-order.number_lookup.failed",
      },
      error,
      "Custom-order number unavailable; rendering the payment result without it",
    );

    return null;
  }
}

/**
 * The outcome mark. A paid order is the store's biggest moment, so it takes the filled event
 * colour; a pending or failed payment takes its status tint, quiet and clear.
 */
function outcomeMark(tone: "danger" | "success" | "warning") {
  return match(tone)
    .with("success", () => ({
      className: "bg-event text-event-foreground",
      icon: <CheckCircle aria-hidden="true" className="size-9" />,
    }))
    .with("warning", () => ({
      className: "tone-warning",
      icon: <DangerTriangle aria-hidden="true" className="size-9" />,
    }))
    .with("danger", () => ({
      className: "tone-danger",
      icon: <CloseCircle aria-hidden="true" className="size-9" />,
    }))
    .exhaustive();
}

/** Counts the purchase for a customer who can read the order; a visitor without a session would only get a refusal. */
async function SignedInPurchaseEvent({ orderId }: { orderId: number }) {
  return hasSessionCookie((await cookies()).getAll()) ? <PurchaseEvent orderId={orderId} /> : null;
}

/** The result itself; exported for tests, which render it without the Suspense shell. */
export async function PaymentResult({
  loadCustomOrderNumber = loadCustomOrderNumberFromSession,
  searchParams,
}: PaymentResultPageProps) {
  const result = readPaymentResult(await searchParams);
  // Only the succeeded copy of a known purpose names the order, so only that case reads the number.
  const customOrderId = result.outcome === "succeeded"
    && result.target.target === "custom-order"
    && result.target.purpose !== null
    && result.target.customOrderId
    ? parseOrderId(result.target.customOrderId)
    : null;
  const customOrderNumber = customOrderId === null
    ? null
    : await customOrderNumberOrNull(loadCustomOrderNumber, customOrderId);
  const { description, title, tone } = paymentResultCopy(result, customOrderNumber);
  const mark = outcomeMark(tone);
  const countedOrderId = clientEnv.analytics === null ? null : purchasedOrderId(result);
  const orderAction = match(result.target)
    .with({ target: "order" }, ({ orderId }) => ({
      href: orderId ? `/profile/orders/${encodeURIComponent(orderId)}` : "/profile/orders",
      label: orderId ? "مشاهده سفارش" : "مشاهده سفارش‌ها",
    }))
    .with({ target: "custom-order" }, ({ customOrderId: rawId }) => ({
      href: rawId
        ? `/profile/custom-orders/${encodeURIComponent(rawId)}`
        : "/profile/custom-orders",
      label: rawId ? "مشاهدهٔ سفارش" : "مشاهدهٔ سفارش‌های اختصاصی",
    }))
    .exhaustive();

  return (
    <div className="site-container page-state-min-height pb-section pt-header-clear grid place-items-center">
      {countedOrderId === null ? null : (
        <Suspense fallback={null}>
          <SignedInPurchaseEvent orderId={countedOrderId} />
        </Suspense>
      )}
      {/* One flat card: the mark, the result as the h1, one muted line, then the next steps. */}
      <section className="rounded-surface bg-surface-secondary grid w-full max-w-xl justify-items-center gap-6 px-6 py-10 text-center sm:px-10 sm:py-14">
        <span
          aria-hidden="true"
          className={`grid size-18 place-items-center rounded-full ${mark.className}`}
        >
          {mark.icon}
        </span>
        <div className="grid gap-2">
          <h1 className="type-page-title text-balance">{title}</h1>
          {/* A failure interrupts as an alert; the other outcomes are a polite status. */}
          <p
            className="type-body text-muted mx-auto max-w-md text-pretty"
            role={tone === "danger" ? "alert" : "status"}
          >
            {description}
          </p>
        </div>
        <div className="grid w-full gap-3 sm:flex sm:w-auto sm:justify-center">
          <LinkButton className="w-full sm:w-auto" href={orderAction.href} size="lg">
            {orderAction.label}
          </LinkButton>
          <LinkButton className="w-full sm:w-auto" href="/shop" size="lg" variant="outline">
            بازگشت به فروشگاه
          </LinkButton>
        </div>
      </section>
    </div>
  );
}

/** The result reads the redirect query, so it streams inside Suspense and the shell prerenders. */
export function PaymentResultRoutePage(props: PaymentResultPageProps) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <PaymentResult {...props} />
    </Suspense>
  );
}
