import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";
import { commitTransaction, createLocalReq, initTransaction } from "payload";

import type { InvoiceTarget } from "@/shared/lib";

import type { CustomOrder, Order } from "../../generated/payload-types";

import {
  createFixtureCustomer,
  createFixtureCustomOrder,
  createFixtureCustomOrderPayment,
  createFixtureOrder,
  createFixtureSdkAttempt,
  createFixtureVariant,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

// The incident paths write error logs on purpose; capture them so the run stays quiet and tests can read them.
const logs = captureLogs("cms", "trace");

function loggedEvents(name: string) {
  return logs.records().filter((record) => record.event === name);
}

const ORDER_AMOUNT = 250_000;
const INCIDENT_REASON = "پرداخت برای سفارشی ثبت شد که قابل پرداخت نبود.";

/** A request as the SDK dispatcher builds it: fresh, no user, no transaction. */
function eventReq(database: Payload): Promise<PayloadRequest> {
  return createLocalReq({ context: { skipRevalidate: true, }, }, database);
}

async function serviceReq(database: Payload): Promise<PayloadRequest> {
  const req = await eventReq(database);

  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return req;
}

async function inTransaction<T>(database: Payload, work: (req: PayloadRequest) => Promise<T>): Promise<T> {
  const req = await serviceReq(database);

  await initTransaction(req);
  const result = await work(req);

  await commitTransaction(req);

  return result;
}

const orderTarget = (order: Order): InvoiceTarget => ({ orderId: order.id, purpose: "full", targetType: "order", });

async function pendingOrder(database: Payload, paymentDeadline?: string): Promise<Order> {
  const variant = await createFixtureVariant(database, { stockQuantity: 3, });
  const customer = await createFixtureCustomer(database);

  return createFixtureOrder(database, { customer, finalAmount: ORDER_AMOUNT, items: [{ quantity: 1, variant, }], paymentDeadline, });
}

/** An SDK attempt on the target's invoice, with the invoice id and the target's payment id. */
async function attemptOn(database: Payload, target: InvoiceTarget) {
  const { ensureTargetInvoice } = await import("@/shared/lib");
  const attempt = await createFixtureSdkAttempt(database, { status: "verifying", target, });
  const { invoiceId, paymentId, } = await ensureTargetInvoice(await serviceReq(database), target);

  return { attemptId: String(attempt.id), invoiceId, paymentId, };
}

function paidEvent(name: "onInvoicePaid" | "onInvoicePaidLate", invoiceId: string, attemptId: string, amount: { amount: number; unit: "IRR" | "IRT" }) {
  return {
    invoiceId,
    name,
    payload: { amount, attemptId, methodType: "zibal", ...(name === "onInvoicePaidLate" ? { invoiceStatus: "paid", } : {}), },
  } as const;
}

function toman(amount: number) {
  return { amount, unit: "IRT", } as const;
}

async function paymentOf(database: Payload, id: number) {
  return database.findByID({ collection: "payments", depth: 0, id, overrideAccess: true, });
}

async function orderStatus(database: Payload, id: number) {
  return (await database.findByID({ collection: "orders", depth: 0, id, overrideAccess: true, })).status;
}

async function customOrderStatus(database: Payload, id: number) {
  return (await database.findByID({ collection: "custom-orders", depth: 0, id, overrideAccess: true, })).status;
}

async function settlementsOf(database: Payload, paymentId: number) {
  return (await database.find({
    collection: "payment-settlements",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    sort: "id",
    where: { payment: { equals: paymentId, }, },
  })).docs;
}

async function refundsOf(database: Payload, paymentId: number) {
  return (await database.find({
    collection: "order-refunds",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    sort: "id",
    where: { payment: { equals: paymentId, }, },
  })).docs;
}

async function paymentOutbox(database: Payload, paymentId: number) {
  return (await database.find({
    collection: "outbox-events",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    sort: "id",
    where: { and: [{ aggregate: { equals: "payment", }, }, { aggregateId: { equals: String(paymentId), }, }], },
  })).docs.map(({ payload: eventPayload, type, }) => ({ payload: eventPayload, type, }));
}

async function markInvoicePaid(database: Payload, invoiceId: string) {
  await database.update({ collection: "payment-invoices", data: { status: "paid", }, id: Number(invoiceId), overrideAccess: true, });
}

async function handlers() {
  return (await import("./event-settlement.service")).paymentEventHandlers;
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("the payment plugin dispatches SDK events to the shop handlers", async () => {
    const eventHandlers = await handlers();
    // The SDK keeps the `events` option on `config.custom` under this key (`sdk:payment/src/payload/plugin.ts:99`).
    const custom = payload.config.custom as { nexloadPaymentEvents?: { handlers: Record<string, unknown> } } | undefined;
    const registered = custom?.nexloadPaymentEvents?.handlers ?? {};

    assert.equal(registered.onInvoicePaid, eventHandlers.onInvoicePaid);
    assert.equal(registered.onInvoicePaidLate, eventHandlers.onInvoicePaidLate);
    assert.equal(registered.onAttemptFailed, eventHandlers.onAttemptFailed);
  });

  test("onInvoicePaid pays the order once: paidAmount, paidAt, payment.verified and one settlement", async () => {
    const { onInvoicePaid } = await handlers();
    const order = await pendingOrder(payload);
    const { attemptId, invoiceId, paymentId, } = await attemptOn(payload, orderTarget(order));

    await markInvoicePaid(payload, invoiceId);
    await onInvoicePaid(paidEvent("onInvoicePaid", invoiceId, attemptId, toman(ORDER_AMOUNT)), await eventReq(payload));
    const payment = await paymentOf(payload, paymentId);
    const settlements = await settlementsOf(payload, paymentId);

    assert.equal(await orderStatus(payload, order.id), "paid");
    assert.equal(payment.paidAmount, ORDER_AMOUNT);
    assert.equal(payment.status, "paid");
    assert.ok(payment.paidAt);
    assert.deepEqual(await paymentOutbox(payload, paymentId), [
      { payload: { orderId: order.id, paymentId, succeeded: true, }, type: "payment.verified", },
    ]);
    assert.deepEqual(settlements.map(({ amount, attempt, kind, }) => ({ amount, attempt, kind, })), [
      { amount: ORDER_AMOUNT, attempt: attemptId, kind: "paid", },
    ]);
    assert.equal((await refundsOf(payload, paymentId)).length, 0);
  });

  test("the same onInvoicePaid delivered twice books once and adds the amount once (Review Focus 5)", async () => {
    const { onInvoicePaid } = await handlers();
    const order = await pendingOrder(payload);
    const { attemptId, invoiceId, paymentId, } = await attemptOn(payload, orderTarget(order));

    await markInvoicePaid(payload, invoiceId);
    const event = paidEvent("onInvoicePaid", invoiceId, attemptId, toman(ORDER_AMOUNT));

    await onInvoicePaid(event, await eventReq(payload));
    const paidAt = (await paymentOf(payload, paymentId)).paidAt;

    await onInvoicePaid(event, await eventReq(payload));
    const payment = await paymentOf(payload, paymentId);

    assert.equal(payment.paidAmount, ORDER_AMOUNT);
    assert.equal(payment.paidAt, paidAt);
    assert.equal((await settlementsOf(payload, paymentId)).length, 1);
    assert.equal((await paymentOutbox(payload, paymentId)).length, 1);
    assert.equal((await refundsOf(payload, paymentId)).length, 0);
  });

  test("a handler that throws after recordSettlement rolls back everything; the next delivery settles (Review Focus 5)", async () => {
    const { createPaymentEventHandlers, paymentEventHandlers } = await import("./event-settlement.service");
    const { applyCustomOrderTransition } = await import("@/modules/custom-orders");
    const failing = createPaymentEventHandlers({
      applyCustomOrderTransition,
      applyOrderTransition: () => Promise.reject(new Error("STUBBED_TRANSITION_FAILURE")),
    });
    const order = await pendingOrder(payload);
    const { attemptId, invoiceId, paymentId, } = await attemptOn(payload, orderTarget(order));

    await markInvoicePaid(payload, invoiceId);
    const event = paidEvent("onInvoicePaid", invoiceId, attemptId, toman(ORDER_AMOUNT));

    await assert.rejects(failing.onInvoicePaid(event, await eventReq(payload)), /STUBBED_TRANSITION_FAILURE/u);
    assert.equal((await settlementsOf(payload, paymentId)).length, 0);
    assert.equal((await paymentOf(payload, paymentId)).paidAmount, 0);
    assert.equal(await orderStatus(payload, order.id), "pending-payment");

    await paymentEventHandlers.onInvoicePaid(event, await eventReq(payload));
    assert.equal((await settlementsOf(payload, paymentId)).length, 1);
    assert.equal((await paymentOf(payload, paymentId)).paidAmount, ORDER_AMOUNT);
    assert.equal(await orderStatus(payload, order.id), "paid");
  });

  test("onInvoicePaidLate on an expired order books the capture, opens the incident refund and rejects the payment", async () => {
    const { onInvoicePaidLate } = await handlers();
    const order = await pendingOrder(payload);
    const { attemptId, invoiceId, paymentId, } = await attemptOn(payload, orderTarget(order));

    await payload.update({ collection: "orders", data: { status: "expired", }, id: order.id, overrideAccess: true, });
    await onInvoicePaidLate(paidEvent("onInvoicePaidLate", invoiceId, attemptId, toman(ORDER_AMOUNT)), await eventReq(payload));
    const refunds = await refundsOf(payload, paymentId);

    assert.equal(await orderStatus(payload, order.id), "expired");
    assert.equal((await paymentOf(payload, paymentId)).paidAmount, ORDER_AMOUNT);
    assert.deepEqual(refunds.map(({ amount, cause, reason, status, }) => ({ amount, cause, reason, status, })), [
      { amount: ORDER_AMOUNT, cause: "verification-incident", reason: INCIDENT_REASON, status: "pending", },
    ]);
    assert.deepEqual(await paymentOutbox(payload, paymentId), [
      { payload: { orderId: order.id, reason: "order-expired", }, type: "payment.rejected", },
    ]);
    assert.equal((await settlementsOf(payload, paymentId))[0]?.kind, "late");
    assert.ok(loggedEvents("payment.verification.incident").some((record) => record.attemptId === attemptId));
  });

  test("a second paid attempt on an already-paid order is late: incident refund, order unchanged (Review Focus 1)", async () => {
    const { onInvoicePaid, onInvoicePaidLate } = await handlers();
    const order = await pendingOrder(payload);
    const first = await attemptOn(payload, orderTarget(order));
    const second = await attemptOn(payload, orderTarget(order));

    await markInvoicePaid(payload, first.invoiceId);
    await onInvoicePaid(paidEvent("onInvoicePaid", first.invoiceId, first.attemptId, toman(ORDER_AMOUNT)), await eventReq(payload));
    await onInvoicePaidLate(paidEvent("onInvoicePaidLate", second.invoiceId, second.attemptId, toman(ORDER_AMOUNT)), await eventReq(payload));
    const payment = await paymentOf(payload, first.paymentId);
    const refunds = await refundsOf(payload, first.paymentId);
    const transitions = await payload.find({
      collection: "order-events",
      depth: 0,
      overrideAccess: true,
      where: { and: [{ order: { equals: order.id, }, }, { type: { equals: "paid", }, }], },
    });

    assert.equal(await orderStatus(payload, order.id), "paid");
    assert.equal(transitions.totalDocs, 1);
    assert.equal(payment.paidAmount, 2 * ORDER_AMOUNT);
    assert.deepEqual(refunds.map(({ amount, cause, }) => ({ amount, cause, })), [{ amount: ORDER_AMOUNT, cause: "verification-incident", }]);
    assert.deepEqual((await settlementsOf(payload, first.paymentId)).map(({ kind, }) => kind), ["paid", "late"]);
    assert.deepEqual((await paymentOutbox(payload, first.paymentId)).map(({ payload: eventPayload, type, }) => ({ payload: eventPayload, type, })), [
      { payload: { orderId: order.id, paymentId: first.paymentId, succeeded: true, }, type: "payment.verified", },
      { payload: { orderId: order.id, reason: "order-already-paid", }, type: "payment.rejected", },
    ]);
  });

  test("a capture on an invoice the expiry job already cancelled takes the late path; the order stays expired", async () => {
    const { expireOrder } = await import("@/modules/orders");
    const { onInvoicePaidLate } = await handlers();
    const order = await pendingOrder(payload, new Date(Date.now() - 60_000).toISOString());
    const { attemptId, invoiceId, paymentId, } = await attemptOn(payload, orderTarget(order));

    // The attempt was still `redirected` when the job ran; the provider's begin-verify comes right after.
    await payload.update({ collection: "payment-attempts", data: { status: "redirected", }, id: Number(attemptId), overrideAccess: true, });
    assert.equal(await expireOrder(await serviceReq(payload), order.id), true);
    assert.equal((await payload.findByID({ collection: "payment-invoices", depth: 0, id: Number(invoiceId), overrideAccess: true, })).status, "cancelled");

    await onInvoicePaidLate(paidEvent("onInvoicePaidLate", invoiceId, attemptId, toman(ORDER_AMOUNT)), await eventReq(payload));

    assert.equal(await orderStatus(payload, order.id), "expired");
    assert.equal((await paymentOf(payload, paymentId)).paidAmount, ORDER_AMOUNT);
    assert.deepEqual((await refundsOf(payload, paymentId)).map(({ amount, cause, }) => ({ amount, cause, })), [
      { amount: ORDER_AMOUNT, cause: "verification-incident", },
    ]);
  });

  test("an attempt abandoned past its verify window lets the order expire; its late success still opens the incident refund", async () => {
    const { expireOrder } = await import("@/modules/orders");
    const { cmsEnv } = await import("@/shared/lib");
    const order = await pendingOrder(payload, new Date(Date.now() - 60_000).toISOString());
    const target = orderTarget(order);
    // Zibal's inquiry answers `pending` for an unpaid trackId, so the SDK leaves the attempt `verifying` for good.
    const attempt = await createFixtureSdkAttempt(payload, {
      authority: `abandoned-${order.id}`,
      createdAt: new Date(Date.now() - 26 * 60_000),
      status: "verifying",
      target,
    });
    const invoiceId = Number(typeof attempt.invoice === "number" ? attempt.invoice : attempt.invoice.id);
    const { ensureTargetInvoice } = await import("@/shared/lib");
    const { paymentId, } = await ensureTargetInvoice(await serviceReq(payload), target);

    assert.equal(await expireOrder(await serviceReq(payload), order.id), true);
    assert.equal(await orderStatus(payload, order.id), "expired");
    assert.equal((await payload.findByID({ collection: "payment-invoices", depth: 0, id: invoiceId, overrideAccess: true, })).status, "cancelled");

    // The provider confirms the old attempt late, through the SDK operation the API worker calls.
    const endpoint = payload.config.endpoints.find((candidate) => (
      candidate.path === "/operations/payment/recordVerification" && candidate.method === "post"
    ));
    const req = await eventReq(payload);
    const body = JSON.stringify({
      attemptId: String(attempt.id),
      result: { status: "paid", verifiedAmount: toman(ORDER_AMOUNT), },
    });

    req.headers = new Headers({ authorization: `Bearer ${cmsEnv.paymentServiceToken}`, "content-type": "application/json", });
    Object.assign(req, { text: () => Promise.resolve(body), });
    assert.ok(endpoint);
    const response = await endpoint.handler(req);

    assert.equal(response.status, 200);
    assert.equal(
      (await payload.findByID({ collection: "payment-attempts", depth: 0, id: attempt.id, overrideAccess: true, })).status,
      "paid",
    );

    // The SDK writes `onInvoicePaidLate` and dispatches it after its commit; the shop handler books the refund.
    let refunds = await refundsOf(payload, paymentId);

    for (let tries = 0; refunds.length === 0 && tries < 50; tries += 1) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      refunds = await refundsOf(payload, paymentId);
    }

    assert.equal(await orderStatus(payload, order.id), "expired");
    assert.equal((await paymentOf(payload, paymentId)).paidAmount, ORDER_AMOUNT);
    assert.deepEqual(refunds.map(({ amount, cause, }) => ({ amount, cause, })), [{ amount: ORDER_AMOUNT, cause: "verification-incident", }]);
    assert.deepEqual((await settlementsOf(payload, paymentId)).map(({ kind, }) => kind), ["late"]);
  });

  for (const name of ["onInvoicePaid", "onInvoicePaidLate"] as const) {
    test(`${name} for an order the admin cancelled opens the incident refund; the order stays cancelled`, async () => {
      const { applyOrderTransition } = await import("@/modules/orders");
      const eventHandlers = await handlers();
      const order = await pendingOrder(payload);
      const { attemptId, invoiceId, paymentId, } = await attemptOn(payload, orderTarget(order));

      await payload.update({ collection: "payment-attempts", data: { status: "redirected", }, id: Number(attemptId), overrideAccess: true, });
      const cancelled = await inTransaction(payload, (req) => applyOrderTransition(req, {
        actor: { kind: "staff", role: "admin", },
        actorId: "1",
        actorName: "مدیر",
        orderId: order.id,
        reason: "درخواست مشتری",
        to: "cancelled",
      }));

      assert.ok(!("refused" in cancelled));
      await eventHandlers[name](paidEvent(name, invoiceId, attemptId, toman(ORDER_AMOUNT)), await eventReq(payload));

      assert.equal(await orderStatus(payload, order.id), "cancelled");
      assert.equal((await paymentOf(payload, paymentId)).paidAmount, ORDER_AMOUNT);
      assert.deepEqual((await refundsOf(payload, paymentId)).map(({ amount, cause, }) => ({ amount, cause, })), [
        { amount: ORDER_AMOUNT, cause: "verification-incident", },
      ]);
      assert.deepEqual(await paymentOutbox(payload, paymentId), [
        { payload: { orderId: order.id, reason: "order-cancelled", }, type: "payment.rejected", },
      ]);
      assert.equal((await settlementsOf(payload, paymentId))[0]?.kind, "late");
    });
  }

  test("onAttemptFailed AMOUNT_MISMATCH books the verified amount from the SDK verification row and refunds it", async () => {
    const { onAttemptFailed } = await handlers();
    const order = await pendingOrder(payload);
    const { attemptId, invoiceId, paymentId, } = await attemptOn(payload, orderTarget(order));

    await payload.create({
      collection: "payment-verifications",
      data: {
        attempt: Number(attemptId),
        outcome: "failed",
        provider: "zibal",
        receivedAt: new Date().toISOString(),
        verifiedAmount: { amount: 2_600_000, unit: "IRR", },
      },
      overrideAccess: true,
    });
    const event = { invoiceId, name: "onAttemptFailed", payload: { attemptId, failureCode: "AMOUNT_MISMATCH", }, } as const;

    await onAttemptFailed(event, await eventReq(payload));
    await onAttemptFailed(event, await eventReq(payload));

    assert.equal(await orderStatus(payload, order.id), "pending-payment");
    assert.equal((await paymentOf(payload, paymentId)).paidAmount, 260_000);
    assert.deepEqual((await refundsOf(payload, paymentId)).map(({ amount, cause, reason, }) => ({ amount, cause, reason, })), [
      { amount: 260_000, cause: "verification-incident", reason: INCIDENT_REASON, },
    ]);
    assert.deepEqual((await settlementsOf(payload, paymentId)).map(({ amount, kind, }) => ({ amount, kind, })), [
      { amount: 260_000, kind: "mismatch", },
    ]);
    assert.deepEqual(await paymentOutbox(payload, paymentId), []);
  });

  test("onAttemptFailed with any other code writes payment.verified succeeded false and moves no money", async () => {
    const { onAttemptFailed } = await handlers();
    const order = await pendingOrder(payload);
    const { attemptId, invoiceId, paymentId, } = await attemptOn(payload, orderTarget(order));

    await onAttemptFailed({ invoiceId, name: "onAttemptFailed", payload: { attemptId, failureCode: "GATEWAY_ERROR", }, }, await eventReq(payload));

    assert.equal((await paymentOf(payload, paymentId)).paidAmount, 0);
    assert.equal((await settlementsOf(payload, paymentId)).length, 0);
    assert.equal((await refundsOf(payload, paymentId)).length, 0);
    assert.deepEqual(await paymentOutbox(payload, paymentId), [
      { payload: { orderId: order.id, paymentId, succeeded: false, }, type: "payment.verified", },
    ]);
  });

  test("a captured Rial amount that is not a whole Toman is a mismatch: refunded rounded up, order not paid", async () => {
    const { onInvoicePaid } = await handlers();
    const order = await pendingOrder(payload);
    const { attemptId, invoiceId, paymentId, } = await attemptOn(payload, orderTarget(order));

    await markInvoicePaid(payload, invoiceId);
    await onInvoicePaid(paidEvent("onInvoicePaid", invoiceId, attemptId, { amount: 2_500_005, unit: "IRR", }), await eventReq(payload));

    assert.equal(await orderStatus(payload, order.id), "pending-payment");
    assert.equal((await paymentOf(payload, paymentId)).paidAmount, 250_001);
    assert.equal((await refundsOf(payload, paymentId))[0]?.amount, 250_001);
    assert.equal((await settlementsOf(payload, paymentId))[0]?.kind, "mismatch");
  });

  test("a custom-order deposit moves it to deposit-paid and a balance to ready-to-ship", async () => {
    const { onInvoicePaid } = await handlers();
    const customer = await createFixtureCustomer(payload);
    const depositOrder: CustomOrder = await createFixtureCustomOrder(payload, { customer, });
    const deposit = await attemptOn(payload, { customOrderId: depositOrder.id, purpose: "deposit", targetType: "custom-order", });

    await markInvoicePaid(payload, deposit.invoiceId);
    await onInvoicePaid(paidEvent("onInvoicePaid", deposit.invoiceId, deposit.attemptId, toman(depositOrder.depositAmount)), await eventReq(payload));

    assert.equal(await customOrderStatus(payload, depositOrder.id), "deposit-paid");
    assert.equal((await paymentOf(payload, deposit.paymentId)).paidAmount, depositOrder.depositAmount);

    const balanceOrder = await createFixtureCustomOrder(payload, { customer, orderTotal: 1_000_000, status: "awaiting-balance", });

    await createFixtureCustomOrderPayment(payload, { customOrder: balanceOrder, paidAmount: 500_000, purpose: "deposit", });
    const balance = await attemptOn(payload, { customOrderId: balanceOrder.id, purpose: "balance", targetType: "custom-order", });

    await markInvoicePaid(payload, balance.invoiceId);
    await onInvoicePaid(paidEvent("onInvoicePaid", balance.invoiceId, balance.attemptId, toman(500_000)), await eventReq(payload));

    assert.equal(await customOrderStatus(payload, balanceOrder.id), "ready-to-ship");
    assert.equal((await paymentOf(payload, balance.paymentId)).paidAmount, 500_000);
    assert.equal((await settlementsOf(payload, balance.paymentId))[0]?.kind, "paid");
  });

  test("a custom-order capture its lifecycle refuses, or a wrong amount, is recorded with no refund row", async () => {
    const { onAttemptFailed, onInvoicePaid } = await handlers();
    const customer = await createFixtureCustomer(payload);
    const expired = await createFixtureCustomOrder(payload, { customer, });
    const refused = await attemptOn(payload, { customOrderId: expired.id, purpose: "deposit", targetType: "custom-order", });

    await payload.update({ collection: "custom-orders", data: { status: "expired", }, id: expired.id, overrideAccess: true, });
    await onInvoicePaid(paidEvent("onInvoicePaid", refused.invoiceId, refused.attemptId, toman(expired.depositAmount)), await eventReq(payload));

    assert.equal(await customOrderStatus(payload, expired.id), "expired");
    assert.equal((await paymentOf(payload, refused.paymentId)).paidAmount, expired.depositAmount);
    assert.equal((await refundsOf(payload, refused.paymentId)).length, 0);
    assert.equal((await settlementsOf(payload, refused.paymentId))[0]?.kind, "late");

    const mismatched = await createFixtureCustomOrder(payload, { customer, });
    const wrong = await attemptOn(payload, { customOrderId: mismatched.id, purpose: "deposit", targetType: "custom-order", });

    await payload.create({
      collection: "payment-verifications",
      data: {
        attempt: Number(wrong.attemptId),
        outcome: "failed",
        provider: "zibal",
        receivedAt: new Date().toISOString(),
        verifiedAmount: { amount: 10_000, unit: "IRR", },
      },
      overrideAccess: true,
    });
    await onAttemptFailed(
      { invoiceId: wrong.invoiceId, name: "onAttemptFailed", payload: { attemptId: wrong.attemptId, failureCode: "AMOUNT_MISMATCH", }, },
      await eventReq(payload),
    );

    assert.equal(await customOrderStatus(payload, mismatched.id), "awaiting-deposit");
    assert.equal((await paymentOf(payload, wrong.paymentId)).paidAmount, 1_000);
    assert.equal((await refundsOf(payload, wrong.paymentId)).length, 0);
    assert.equal((await settlementsOf(payload, wrong.paymentId))[0]?.kind, "mismatch");
  });

  test("two attempts on one order settled at the same time both complete: paid once, one incident refund", async () => {
    const { onInvoicePaid, onInvoicePaidLate } = await handlers();

    for (let round = 0; round < 5; round += 1) {
      const order = await pendingOrder(payload);
      const first = await attemptOn(payload, orderTarget(order));
      const second = await attemptOn(payload, orderTarget(order));

      await markInvoicePaid(payload, first.invoiceId);
      await Promise.all([
        onInvoicePaid(paidEvent("onInvoicePaid", first.invoiceId, first.attemptId, toman(ORDER_AMOUNT)), await eventReq(payload)),
        onInvoicePaidLate(paidEvent("onInvoicePaidLate", second.invoiceId, second.attemptId, toman(ORDER_AMOUNT)), await eventReq(payload)),
      ]);
      const paidTransitions: { totalDocs: number } = await payload.find({
        collection: "order-events",
        depth: 0,
        overrideAccess: true,
        where: { and: [{ order: { equals: order.id, }, }, { type: { equals: "paid", }, }], },
      });

      assert.equal(await orderStatus(payload, order.id), "paid");
      assert.equal(paidTransitions.totalDocs, 1);
      assert.equal((await paymentOf(payload, first.paymentId)).paidAmount, 2 * ORDER_AMOUNT);
      assert.deepEqual((await refundsOf(payload, first.paymentId)).map(({ amount, cause, }) => ({ amount, cause, })), [
        { amount: ORDER_AMOUNT, cause: "verification-incident", },
      ]);
    }
  });

  test("a late balance payment on a custom order still awaiting its deposit is not order-already-paid", async () => {
    const { lateRejection } = await import("./_invoice-target.service");
    const customer = await createFixtureCustomer(payload);
    const customOrder = await createFixtureCustomOrder(payload, { customer, });
    const target = { customOrderId: customOrder.id, purpose: "balance", targetType: "custom-order", } as const;

    assert.equal(customOrder.status, "awaiting-deposit");
    assert.equal(await lateRejection(await serviceReq(payload), target), "session-expired");
    await payload.update({ collection: "custom-orders", data: { status: "ready-to-ship", }, id: customOrder.id, overrideAccess: true, });
    assert.equal(await lateRejection(await serviceReq(payload), target), "order-already-paid");
  });

  test("a malformed SDK payload is logged once as payment.event.payload_invalid and dropped without retry", async () => {
    const { onAttemptFailed, onInvoicePaid } = await handlers();
    const order = await pendingOrder(payload);
    const { invoiceId, paymentId, } = await attemptOn(payload, orderTarget(order));
    const before = loggedEvents("payment.event.payload_invalid").length;

    await onInvoicePaid({ invoiceId, name: "onInvoicePaid", payload: { attemptId: "x", }, }, await eventReq(payload));
    await onAttemptFailed({ invoiceId, name: "onAttemptFailed", payload: null, }, await eventReq(payload));

    const records = loggedEvents("payment.event.payload_invalid").slice(before);

    assert.equal(records.length, 2);
    // Only a code and the issue count are logged: the Zod issues would echo the SDK payload into the log.
    for (const record of records) {
      assert.ok(Number(record.issueCount) > 0);
      assert.match(JSON.stringify(record), /PAYMENT_EVENT_PAYLOAD_INVALID/u);
      assert.doesNotMatch(JSON.stringify(record), /invalid_type|ZodError/u);
    }
    assert.equal((await settlementsOf(payload, paymentId)).length, 0);
    assert.equal((await paymentOf(payload, paymentId)).paidAmount, 0);
  });
}
