import type { OrderReceipt } from "@repo/contracts/cms";
import type { Payload } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { orderReceiptSchema } from "@repo/contracts/cms";
import { createLocalReq, initTransaction, killTransaction } from "payload";
import * as z from "zod";

import type { Order } from "../../generated/payload-types";

import {
  createFixtureCustomer,
  createFixtureOrder,
  createFixturePaidPayment,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
  fixtureStaffUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  // The helpers close over the narrowed client: `payload` is not narrowed inside a nested function.
  const database: Payload = payload;

  const PAID_AT = "2026-12-01T09:00:00.000Z";

  /** An order of 3 pieces for 300,000 Toman whose payment took money. Only a paid one has that in its history. */
  async function fixtureOrder({ isPaid = true, status = "processing" as Order["status"], } = {}) {
    const variant = await createFixtureVariant(database, { stockQuantity: 5, });
    const customer = await createFixtureCustomer(database);
    const order = await createFixtureOrder(database, {
      customer,
      finalAmount: 300_000,
      items: [{ quantity: 2, variant, }, { quantity: 1, variant, }],
      status,
    });
    const payment = await createFixturePaidPayment(database, { order, paidAmount: 300_000, });

    if (isPaid) await database.create({
      collection: "order-events",
      context: { skipRevalidate: true, },
      data: { actorId: null, actorName: "سامانه", actorType: "system", createdAt: PAID_AT, metadata: {}, order: order.id, type: "paid", },
      overrideAccess: true,
    });

    return { customer, order, payment, sku: variant.sku, };
  }

  async function customerReceipt(customerId: number, orderId: number): Promise<OrderReceipt> {
    const { orderHandlers } = await import("./order.operations");
    const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

    req.headers = await customerAssertionHeaders(customerId);
    req.user = fixtureServiceUser() as unknown as typeof req.user;

    return orderHandlers.getReceiptForCustomer({
      errors: fixtureOperationErrors,
      input: { customerId, orderId, },
      operation,
      req,
    });
  }

  async function staffReceipt(orderId: number, role: "admin" | "employee" = "employee"): Promise<OrderReceipt> {
    const { orderHandlers } = await import("./order.operations");
    const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

    req.user = fixtureStaffUser(role) as unknown as typeof req.user;

    return orderHandlers.getStaffReceipt({ errors: fixtureOperationErrors, input: { orderId, }, operation, req, });
  }

  test("the customer and an employee get the same receipt of a paid order", async () => {
    const { customer, order, sku, } = await fixtureOrder();
    const receipt = await customerReceipt(customer.id, order.id);

    assert.deepEqual(await staffReceipt(order.id), receipt);
    assert.equal(receipt.number, order.number);
    assert.equal(receipt.paidAt, PAID_AT);
    assert.equal(receipt.finalAmount, 300_000);
    assert.deepEqual(receipt.lines.map((line) => [line.sku, line.quantity, line.lineTotal]), [[sku, 2, 200_000], [sku, 1, 100_000]]);
    assert.ok(receipt.seller.name);
    assert.deepEqual(await z.encodeAsync(orderReceiptSchema, receipt), receipt);
  });

  test("an unpaid order answers a declared 409 to its customer, and staff read that it is not paid", async () => {
    // Money that came late or with a wrong amount is on the payment, and the order is still not paid.
    for (const status of ["pending-payment", "cancelled", "expired"] as const) {
      const { customer, order, } = await fixtureOrder({ isPaid: false, status, });

      await assert.rejects(customerReceipt(customer.id, order.id), { code: "CONFLICT", defined: true, status: 409, }, status);
      assert.equal((await staffReceipt(order.id)).paidAt, null, status);
    }
  });

  test("an order that was paid and then cancelled keeps its receipt", async () => {
    const { customer, order, } = await fixtureOrder({ status: "cancelled", });

    assert.equal((await customerReceipt(customer.id, order.id)).paidAt, PAID_AT);
  });

  test("another customer gets a declared 404, whether the order is paid or not", async () => {
    const stranger = await createFixtureCustomer(database);

    for (const isPaid of [true, false]) {
      const { order, } = await fixtureOrder({ isPaid, status: isPaid ? "paid" : "pending-payment", });

      await assert.rejects(customerReceipt(stranger.id, order.id), { code: "NOT_FOUND", defined: true, status: 404, });
    }
  });

  test("the paid refunds stand on the receipt of the customer, of an employee and of an admin", async () => {
    const { customer, order, payment, } = await fixtureOrder({ status: "delivered", });

    for (const [status, amount] of [["paid", 100_000], ["pending", 50_000]] as const) {
      await database.create({
        collection: "order-refunds",
        context: { skipRevalidate: true, },
        data: {
          amount,
          cause: "return",
          payment: payment.id,
          reason: "کالا برگشت",
          status,
          transferredAt: status === "paid" ? "2026-12-05T08:30:00.000Z" : null,
        },
        overrideAccess: true,
      });
    }
    const refunds = [{ amount: 100_000, transferredAt: "2026-12-05T08:30:00.000Z", }];

    assert.deepEqual((await customerReceipt(customer.id, order.id)).refunds, refunds);
    assert.deepEqual((await staffReceipt(order.id, "employee")).refunds, refunds);
    assert.deepEqual((await staffReceipt(order.id, "admin")).refunds, refunds);
  });

  test("the seller has the first phone number of the shop, and no other channel stands in for it", async () => {
    const { orderHandlers } = await import("./order.operations");
    const { order, } = await fixtureOrder();
    const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

    req.user = fixtureStaffUser("employee") as unknown as typeof req.user;
    // Every test file reads the one row of this global, so the change is rolled back.
    await initTransaction(req);
    try {
      const phoneWith = async (channels: { handle: string; kind: "instagram" | "phone" | "whatsapp" }[]) => {
        await database.updateGlobal({ slug: "contact-channels", data: { channels, }, overrideAccess: true, req, });

        return (await orderHandlers.getStaffReceipt({
          errors: fixtureOperationErrors,
          input: { orderId: order.id, },
          operation,
          req,
        })).seller.phone;
      };

      assert.equal(await phoneWith([{ handle: "shop", kind: "instagram", }]), null);
      assert.equal(await phoneWith([
        { handle: "+989121234567", kind: "whatsapp", },
        { handle: "02188776655", kind: "phone", },
        { handle: "+989351234567", kind: "phone", }
      ]), "02188776655");
    } finally {
      await killTransaction(req);
    }
  });

  test("a missing order answers a declared 404 to staff", async () => {
    await assert.rejects(staffReceipt(2_000_000_000), { code: "NOT_FOUND", defined: true, status: 404, });
  });
}
