import type { Payload } from "payload";

import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import type { Order, OrderRefund } from "@/generated/payload-types";

import {
  createFixtureCustomer,
  createFixtureOrder,
  createFixtureSettlement,
  createFixtureVariant,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const SECOND_MS = 1_000;
const DAY_MS = 86_400_000;

const payload = await integrationPayload();

/** A day far ahead that no other run uses: the test database is shared. */
const randomNow = () => new Date(Date.UTC(2100, 0, 1, 21) + randomInt(0, 580_000) * DAY_MS);

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { startOfTehranDay } = await import("@/shared/lib");
  const { readIncome } = await import("./_income.service");
  const req = await createLocalReq({}, database);

  async function createOrder(): Promise<Order> {
    return createFixtureOrder(database, {
      customer: await createFixtureCustomer(database),
      finalAmount: 250_000,
      items: [{ quantity: 1, variant: await createFixtureVariant(database, { stockQuantity: 1 }) }],
      status: "paid",
    });
  }

  async function createRefund(
    payment: number,
    input: Pick<OrderRefund, "amount" | "cause" | "status"> & { transferredAt: Date },
  ): Promise<OrderRefund> {
    return database.create({
      collection: "order-refunds",
      data: { ...input, payment, reason: "آزمایش", transferredAt: input.transferredAt.toISOString() },
      overrideAccess: true,
    });
  }

  test("each window counts what was received and returned from midnight in Tehran", async () => {
    const now = randomNow();
    const today = startOfTehranDay(now);
    const at = (days: number, seconds = 0) => new Date(today.getTime() + days * DAY_MS + seconds * SECOND_MS);
    const [first, second] = [await createOrder(), await createOrder()];

    // Every amount is a power of two times a thousand, so a sum tells which rows are in it.
    const { payment } = await createFixtureSettlement(database, { amount: 1_000, createdAt: at(0, -1), order: first });

    await createFixtureSettlement(database, { amount: 2_000, createdAt: at(0), order: first });
    await createFixtureSettlement(database, { amount: 4_000, createdAt: at(-6), order: second });
    await createFixtureSettlement(database, { amount: 8_000, createdAt: at(-6, -1), order: second });
    await createFixtureSettlement(database, { amount: 16_000, createdAt: at(-29), order: second });
    await createFixtureSettlement(database, { amount: 32_000, createdAt: at(-29, -1), order: second });
    await createFixtureSettlement(database, { amount: 256_000, createdAt: at(1), order: second });
    await createFixtureSettlement(database, { amount: 64_000, createdAt: at(0), kind: "late", order: second });
    await createFixtureSettlement(database, { amount: 128_000, createdAt: at(0), kind: "mismatch", order: second });

    const paymentId = typeof payment === "number" ? payment : payment.id;

    await createRefund(paymentId, { amount: 100, cause: "return", status: "paid", transferredAt: at(0) });
    const withoutCause = await createRefund(paymentId, { amount: 200, cause: null, status: "paid", transferredAt: at(-6) });

    await createRefund(paymentId, { amount: 3_200, cause: "other", status: "paid", transferredAt: at(-7) });
    await createRefund(paymentId, { amount: 400, cause: "verification-incident", status: "paid", transferredAt: at(0) });
    await createRefund(paymentId, { amount: 800, cause: "return", status: "pending", transferredAt: at(0) });
    await createRefund(paymentId, { amount: 1_600, cause: "return", status: "rejected", transferredAt: at(0) });
    // Staff type this date, so it can lie ahead.
    await createRefund(paymentId, { amount: 6_400, cause: "return", status: "paid", transferredAt: at(1) });

    // The column has a default. With it, this row would prove nothing.
    assert.equal(withoutCause.cause, null);
    assert.deepEqual(await readIncome(req, now), [
      { days: 1, payments: 1, received: 2_000, returned: 100 },
      { days: 7, payments: 3, received: 7_000, returned: 300 },
      { days: 30, payments: 5, received: 31_000, returned: 3_500 },
    ]);
  });

  test("a sum above the largest 32-bit number stays right", async () => {
    const now = randomNow();
    const order = await createOrder();

    await createFixtureSettlement(database, { amount: 2_000_000_001, createdAt: startOfTehranDay(now), order });
    await createFixtureSettlement(database, { amount: 2_000_000_002, createdAt: startOfTehranDay(now), order });

    assert.deepEqual((await readIncome(req, now))[0], { days: 1, payments: 2, received: 4_000_000_003, returned: 0 });
  });

  test("before the first payment every number is zero", async () => {
    assert.deepEqual(await readIncome(req, new Date("2001-05-01T12:00:00Z")), [
      { days: 1, payments: 0, received: 0, returned: 0 },
      { days: 7, payments: 0, received: 0, returned: 0 },
      { days: 30, payments: 0, received: 0, returned: 0 },
    ]);
  });
}
