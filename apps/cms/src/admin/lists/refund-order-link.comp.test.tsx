import type { AccessArgs, DefaultServerCellComponentProps, UIFieldServerProps } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { fixtureStaffUser } from "../../../test/commerce-fixtures";
import { linksOf, renderCard, textOf } from "../../../test/dashboard-fixtures";
import configPromise from "../../payload.config";
import { RefundOrderLinkCell, RefundOrderLinkField } from "./refund-order-link.comp";

const HELP = "واریز یا رد را داخل سفارش ثبت کنید.";

type Call = { collection: string; id: number; overrideAccess: boolean; user?: unknown };

/** A shop with one payment, or without any, that writes down what is asked of it. */
function shopWith(payment: object | null) {
  const calls: Call[] = [];
  const payload = {
    findByID: async (call: Call) => {
      calls.push(call);

      return payment;
    },
  };

  return { calls, payload };
}

const cellProps = (payload: object, rowData: object) => (
  { payload, rowData } as unknown as DefaultServerCellComponentProps
);

const pending = { id: 3, payment: 5, status: "pending" };

const fieldProps = (payload: object, role: "admin" | "employee", data: object = pending) => (
  { data, payload, req: { payload, user: fixtureStaffUser(role) } } as unknown as UIFieldServerProps
);

const targets = [
  { href: "/admin/collections/orders/7", payment: { customOrder: null, order: 7 }, what: "an order" },
  { href: "/admin/collections/custom-orders/9", payment: { customOrder: 9, order: null }, what: "a custom order" },
];

for (const { href, payment, what } of targets) {
  void test(`the refund of ${what} leads there from its row and from its own page`, async () => {
    const { payload } = shopWith(payment);
    const cell = renderCard(await RefundOrderLinkCell(cellProps(payload, { id: 3, payment: 5 })));
    const field = renderCard(await RefundOrderLinkField(fieldProps(payload, "admin")));

    assert.deepEqual(linksOf(cell), [{ href, text: "باز کردن سفارش" }]);
    assert.ok(!cell.includes(HELP));
    assert.deepEqual(linksOf(field), [{ href, text: "باز کردن سفارش" }]);
    assert.ok(field.includes(HELP));
  });
}

for (const status of ["paid", "rejected"]) {
  void test(`a refund that is ${status} keeps the button, without the help to settle it`, async () => {
    const { payload } = shopWith({ customOrder: null, order: 7 });
    const field = renderCard(await RefundOrderLinkField(fieldProps(payload, "admin", { ...pending, status })));

    assert.deepEqual(linksOf(field), [{ href: "/admin/collections/orders/7", text: "باز کردن سفارش" }]);
    assert.ok(!field.includes(HELP));
  });
}

void test("a row reads only the target of its payment, once", async () => {
  const { calls, payload } = shopWith({ customOrder: null, order: 7 });

  await RefundOrderLinkCell(cellProps(payload, { id: 3, payment: 5 }));

  assert.deepEqual(calls, [{
    collection: "payments",
    depth: 0,
    disableErrors: true,
    id: 5,
    overrideAccess: true,
    select: { customOrder: true, order: true },
  }]);
});

void test("the page of a refund reads with the rights of the person who looks", async () => {
  const { calls, payload } = shopWith({ customOrder: null, order: 7 });
  const props = fieldProps(payload, "admin");

  await RefundOrderLinkField(props);

  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.overrideAccess, false);
  assert.equal(calls[0].user, props.req.user);
});

void test("somebody who is no admin gets nothing on the page of a refund, and nothing is read", async () => {
  const payload = { findByID: () => assert.fail("read the payment") };

  assert.equal(await RefundOrderLinkField(fieldProps(payload, "employee")), null);
});

for (const [what, payment] of [["is gone", null], ["pays for nothing", { customOrder: null, order: null }]] as const) {
  void test(`a payment that ${what} leaves a dash and no link`, async () => {
    const { payload } = shopWith(payment);
    const cell = renderCard(await RefundOrderLinkCell(cellProps(payload, { id: 3, payment: 5 })));
    const field = renderCard(await RefundOrderLinkField(fieldProps(payload, "admin")));

    assert.deepEqual([linksOf(cell), textOf(cell)], [[], "—"]);
    assert.deepEqual([linksOf(field), textOf(field)], [[], "|—|"]);
  });
}

void test("a refund whose payment is not known asks for none", async () => {
  const payload = { findByID: () => assert.fail("read a payment without an id") };

  assert.equal(textOf(renderCard(await RefundOrderLinkCell(cellProps(payload, { id: 3 })))), "—");
});

void test("on a form, where Payload draws the cell without a row, it is empty and reads nothing", async () => {
  const props = fieldProps({ findByID: () => assert.fail("read the payment") }, "admin");

  assert.equal(await RefundOrderLinkCell(props as unknown as DefaultServerCellComponentProps), null);
});

void test("every staff member may read payments, and the cell, which reads one without a user, depends on it", async () => {
  const { collections } = await configPromise;
  const payments = collections.find(({ slug }) => slug === "payments");
  const args = { req: { user: fixtureStaffUser("employee") } } as unknown as AccessArgs;

  assert.equal(await payments?.access.read(args), true);
});

void test("the link is the first field of a refund, under its own words", async () => {
  const { collections } = await configPromise;
  const refunds = collections.find(({ slug }) => slug === "order-refunds");
  const link = refunds?.fields[0];

  assert.ok(link?.type === "ui");
  assert.equal(link.name, "orderLink");
  assert.equal(link.label, "باز کردن سفارش");
});
