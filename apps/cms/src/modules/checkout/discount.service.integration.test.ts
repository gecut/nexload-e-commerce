import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";
import { createLocalReq, initTransaction, killTransaction } from "payload";

import type { ProductVariant } from "../../generated/payload-types";

import {
  createFixtureCart,
  createFixtureCustomer,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
  fixtureStaffUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const NOON = "2026-12-24T08:30:00.000Z";
const FIRST_MOMENT = "2026-12-23T20:30:00.000Z";
const LAST_MOMENT = "2026-12-24T20:29:59.999Z";

/** A code of 15 percent for the 24th of December 2026 in Tehran, with the noon that the panel sends for a day. */
function createCode(database: Payload, input: { active: boolean; scope: "all" | "products" }) {
  return database.create({
    collection: "discounts",
    data: {
      ...input,
      basisPoints: 1500,
      code: `fixture-${randomUUID()}`,
      endsAt: NOON,
      kind: "percentage",
      minSubtotal: 0,
      startsAt: NOON,
    },
    overrideAccess: true,
  });
}

/** Writes as support does: the checks of a code read its targets with the rights of the person. */
const asSupport = { overrideAccess: false, user: fixtureStaffUser("employee") as never } as const;

const productOf = ({ product }: ProductVariant) => (typeof product === "number" ? product : product.id);

/** One piece of a published product, a customer, and what a code gives them at a moment. */
async function buyer(database: Payload) {
  const { resolveDiscountEvaluation } = await import("./discount.service");
  const variant = await createFixtureVariant(database, { published: true, stockQuantity: 1 });
  const customer = await createFixtureCustomer(database);
  const productId = productOf(variant);

  const evaluate = async (discountCode: string, now: string, lockDiscount = false) => {
    const req = await createLocalReq({}, database);

    req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];
    assert.ok(await initTransaction(req));
    try {
      return await resolveDiscountEvaluation({
        customerId: customer.id,
        discountCode,
        items: [{ lineTotal: variant.price, productId }],
        lockDiscount,
        now,
        req,
      });
    }
    finally {
      await killTransaction(req);
    }
  };

  return { evaluate, productId, variant };
}

test("a code for one day works for that whole day in Tehran", { skip: !payload }, async () => {
  assert.ok(payload);
  const code = await createCode(payload, { active: true, scope: "all" });
  const { evaluate, variant } = await buyer(payload);

  assert.equal(code.startsAt, FIRST_MOMENT);
  assert.equal(code.endsAt, LAST_MOMENT);

  const before = await evaluate(code.code, "2026-12-23T20:29:59.000Z");

  assert.ok(before.result.status === "rejected");
  assert.equal(before.result.reason, "not-started");

  for (const now of ["2026-12-24T04:30:00.000Z", "2026-12-24T19:30:00.000Z", "2026-12-24T20:29:30.000Z"]) {
    const { result } = await evaluate(code.code, now);

    assert.equal(result.status, "applied", now);
    assert.equal(result.discountAmount, variant.price * 0.15, now);
  }

  const after = await evaluate(code.code, "2026-12-24T20:30:00.000Z");

  assert.ok(after.result.status === "rejected");
  assert.equal(after.result.reason, "expired");
});

test("the shop reads a code without the tables of the panel", { skip: !payload }, async () => {
  assert.ok(payload);
  const code = await createCode(payload, { active: true, scope: "all" });
  const { evaluate } = await buyer(payload);

  for (const lockDiscount of [false, true]) {
    const { discount } = await evaluate(code.code, NOON, lockDiscount);

    assert.equal(discount?.id, code.id);
    assert.equal(discount.targetProducts, undefined);
    assert.equal(discount.targetCategories, undefined);
  }
});

test("a change of the switch alone moves no date", { skip: !payload }, async () => {
  assert.ok(payload);
  const { id } = await createCode(payload, { active: true, scope: "all" });

  await payload.update({ ...asSupport, collection: "discounts", data: { active: false }, id });
  const changed = await payload.findByID({ ...asSupport, collection: "discounts", id });

  assert.equal(changed.active, false);
  assert.equal(changed.startsAt, FIRST_MOMENT);
  assert.equal(changed.endsAt, LAST_MOMENT);
});

test("a code for some products is switched on after its product is there", { skip: !payload }, async () => {
  assert.ok(payload);
  const { id, code } = await createCode(payload, { active: false, scope: "products" });
  const chosen = await buyer(payload);
  const other = await buyer(payload);
  const switchOn = { ...asSupport, collection: "discounts", data: { active: true }, id } as const;

  await assert.rejects(payload.update(switchOn), { message: "برای روشن کردن کد، حداقل یک محصول انتخاب کنید." });
  const target = await payload.create({
    ...asSupport,
    collection: "discount-products",
    data: { discount: id, product: chosen.productId },
  });

  await payload.update(switchOn);
  const stored = await payload.findByID({ ...asSupport, collection: "discounts", depth: 0, id });

  assert.equal(stored.active, true);
  assert.deepEqual(stored.targetProducts?.docs, [target.id]);
  assert.equal((await chosen.evaluate(code, NOON)).result.status, "applied");
  assert.equal((await other.evaluate(code, NOON)).result.status, "rejected");

  await assert.rejects(
    payload.update({ ...asSupport, collection: "discounts", data: { scope: "all" }, id }),
    {
      message: "این کد هنوز محصول یا دسته‌بندی انتخاب‌شده دارد. گزینه قبلی را برگردانید، آن‌ها را از جدول بردارید و بعد گزینه تازه را انتخاب کنید.",
    },
  );
  await assert.rejects(
    payload.delete({ ...asSupport, collection: "discount-products", id: target.id }),
    { message: "این تنها مورد این کد است. اول کد را خاموش و ذخیره کنید." },
  );
});

const NO_KIND = "برای «نوع تخفیف» یکی از گزینه‌ها را انتخاب کنید.";

/** A row as it could be stored before a kind was asked for. No check of the panel runs here. */
async function storeWithoutKind(database: Payload, active: boolean) {
  const { code, id } = await createCode(database, { active: true, scope: "all" });

  await database.db.updateOne({ collection: "discounts", data: { active, basisPoints: null, kind: null }, id });
  const stored = await database.findByID({ collection: "discounts", id });

  assert.equal(stored.kind, null);
  assert.equal(stored.active, active);

  return { code, id };
}

test("no way of saving a code leaves its kind empty", { skip: !payload }, async () => {
  assert.ok(payload);
  const { id } = await createCode(payload, { active: true, scope: "all" });

  await assert.rejects(
    payload.create({
      ...asSupport,
      collection: "discounts",
      data: { active: false, code: `fixture-${randomUUID()}`, endsAt: NOON, minSubtotal: 0, scope: "all", startsAt: NOON },
    }),
    { message: NO_KIND },
  );
  await assert.rejects(
    payload.update({ ...asSupport, collection: "discounts", data: { kind: null }, id }),
    { message: NO_KIND },
  );
  const bulk = await payload.update({
    ...asSupport,
    collection: "discounts",
    data: { kind: null },
    where: { id: { equals: id } },
  });

  assert.deepEqual(bulk.docs, []);
  assert.deepEqual(bulk.errors.map(({ message }) => message), [NO_KIND]);
  assert.equal((await payload.findByID({ collection: "discounts", id })).kind, "percentage");

  const old = await storeWithoutKind(payload, false);

  await assert.rejects(payload.duplicate({ ...asSupport, collection: "discounts", id: old.id }), { message: NO_KIND });
});

test("a stored code without a kind is a code that is switched off for a customer", { skip: !payload }, async () => {
  assert.ok(payload);
  const { cartHandlers } = await import("@/modules/carts/cart.operations");
  const { checkoutHandlers } = await import("./order-placement.operations");
  const variant = await createFixtureVariant(payload, { published: true, stockQuantity: 2 });
  const customer = await createFixtureCustomer(payload);

  await createFixtureCart(payload, { customer, items: [{ quantity: 1, variant }] });
  const switchedOff = await createCode(payload, { active: false, scope: "all" });

  const ask = async (discountCode: string) => {
    assert.ok(payload);
    const req = await createLocalReq({ context: { skipRevalidate: true } }, payload);

    req.headers = await customerAssertionHeaders(customer.id);
    req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];
    const input = { customerId: customer.id, discountCode };
    const call = { errors: fixtureOperationErrors, input, operation: undefined as never, req };

    return {
      preview: (await checkoutHandlers.preview(call)).discountResult,
      quote: (await cartHandlers.quote(call)).discountResult,
    };
  };
  const expected = await ask(switchedOff.code);

  assert.ok(expected.quote.status === "rejected");
  assert.equal(expected.quote.reason, "inactive");

  for (const active of [true, false]) {
    const { code, id } = await storeWithoutKind(payload, active);
    const capture = captureLogs("cms");

    assert.deepEqual(await ask(code), expected);
    const warnings = capture.records().filter(({ event }) => event === "checkout.discount.refused");

    // One for the quote and one for the preview.
    assert.equal(warnings.length, 2);
    for (const warning of warnings) {
      assert.equal(warning.discountId, id);
      assert.equal(warning.reason, "kind-missing");
      assert.equal(warning.level, "warn");
    }
    assert.ok(capture.lines.every((line) => !line.includes(code) && !line.includes(customer.phone)));
  }
});
