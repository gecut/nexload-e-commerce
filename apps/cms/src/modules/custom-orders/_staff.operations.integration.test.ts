import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { customOrderStaffViewSchema } from "@repo/contracts/custom-orders";
import { createLocalReq } from "payload";
import { z } from "zod";

import type { CustomOrder } from "../../generated/payload-types";

import {
  createFixtureCustomer,
  createFixtureCustomOrder,
  createFixtureCustomOrderPayment,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
  fixtureStaffUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;
const FIXTURE_CONTEXT = { skipRevalidate: true, } as const;
const PDF_BYTES = Buffer.from("%PDF-1.4\n%fixture artwork\n");
const REPLACEMENT_BYTES = Buffer.from("%PDF-1.4\n%replacement artwork\n");

async function staffReq(database: Payload, role: "admin" | "employee"): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  req.user = fixtureStaffUser(role) as unknown as PayloadRequest["user"];

  return req;
}

async function customerReq(database: Payload, customerId: number): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  req.headers = await customerAssertionHeaders(customerId);
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return req;
}

async function customOrderIn(database: Payload, status: NonNullable<CustomOrder["status"]>) {
  const customer = await createFixtureCustomer(database);
  const customOrder = await createFixtureCustomOrder(database, { customer, status, });

  return { customer, customOrder, };
}

function storedCustomOrder(database: Payload, id: number) {
  return database.findByID({ collection: "custom-orders", depth: 0, id, overrideAccess: true, });
}

async function eventsOf(database: Payload, customOrderId: number) {
  const events = await database.find({
    collection: "custom-order-events",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    sort: ["createdAt", "id"],
    where: { customOrder: { equals: customOrderId, }, },
  });

  return events.docs;
}

async function filesOf(database: Payload, customOrderId: number) {
  const files = await database.find({
    collection: "custom-order-files",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    sort: ["createdAt", "id"],
    where: { customOrder: { equals: customOrderId, }, },
  });

  return files.docs;
}

function createFixtureFile(database: Payload, customOrder: CustomOrder) {
  return database.create({
    collection: "custom-order-files",
    context: FIXTURE_CONTEXT,
    data: {
      active: true,
      customOrder: customOrder.id,
      placementCode: "front",
      uploadedBy: { actorId: "1", name: "مشتری آزمایشی", type: "customer", },
    },
    file: { data: PDF_BYTES, mimetype: "application/pdf", name: `${randomUUID()}.pdf`, size: PDF_BYTES.length, },
    overrideAccess: true,
  });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("employee cannot add adjustment", async () => {
    const { staffHandlers } = await import("./_staff.operations");
    const { customOrder, } = await customOrderIn(payload, "deposit-paid");

    await assert.rejects(
      staffHandlers.addAdjustment({
        errors: fixtureOperationErrors,
        input: { amount: 50_000, customOrderId: customOrder.id, reason: "تغییر روش چاپ", },
        operation,
        req: await staffReq(payload, "employee"),
      }),
      { status: 403, },
    );
    const adjustments = await payload.count({
      collection: "custom-order-adjustments",
      overrideAccess: true,
      where: { customOrder: { equals: customOrder.id, }, },
    });

    assert.equal(adjustments.totalDocs, 0);
    assert.equal((await storedCustomOrder(payload, customOrder.id)).adjustmentTotal, 0);
  });

  test("adjustment updates adjustmentTotal", async () => {
    const { staffHandlers } = await import("./_staff.operations");
    const { customOrder, } = await customOrderIn(payload, "design-review");

    for (const amount of [50_000, -20_000]) {
      await staffHandlers.addAdjustment({
        errors: fixtureOperationErrors,
        input: { amount, customOrderId: customOrder.id, reason: "توافق تلفنی", },
        operation,
        req: await staffReq(payload, "admin"),
      });
    }
    const stored = await storedCustomOrder(payload, customOrder.id);
    const events = await eventsOf(payload, customOrder.id);

    assert.equal(stored.adjustmentTotal, 30_000);
    assert.equal(stored.status, "design-review");
    assert.deepEqual(
      events.map(({ note, type, }) => ({ note, type, })),
      [{ note: "توافق تلفنی", type: "adjustment-added", }, { note: "توافق تلفنی", type: "adjustment-added", }],
    );
  });

  test("adjustment refused in awaiting-balance", async () => {
    const { staffHandlers } = await import("./_staff.operations");
    const { customOrder, } = await customOrderIn(payload, "awaiting-balance");

    await assert.rejects(
      staffHandlers.addAdjustment({
        errors: fixtureOperationErrors,
        input: { amount: 50_000, customOrderId: customOrder.id, reason: "تغییر روش چاپ", },
        operation,
        req: await staffReq(payload, "admin"),
      }),
      { status: 409, },
    );
    assert.equal((await storedCustomOrder(payload, customOrder.id)).adjustmentTotal, 0);
    assert.deepEqual(await eventsOf(payload, customOrder.id), []);
  });

  test("the first tracking code of a shipped order is no correction, the next one is", async () => {
    const { staffHandlers } = await import("./_staff.operations");
    const { customOrder, } = await customOrderIn(payload, "shipped");

    for (const trackingCode of ["ABC-1", "ABC-2"]) {
      await staffHandlers.setTrackingCode({
        errors: fixtureOperationErrors,
        input: { customOrderId: customOrder.id, trackingCode, },
        operation,
        req: await staffReq(payload, "employee"),
      });
    }
    const events = await eventsOf(payload, customOrder.id);

    assert.deepEqual(events.map(({ metadata, type, }) => ({ metadata, type, })), [
      { metadata: { correction: false, trackingCode: "ABC-1", }, type: "shipped", },
      { metadata: { correction: true, trackingCode: "ABC-2", }, type: "shipped", },
    ]);
  });

  test("a code saved before the shipping is no correction, also when it replaces one", async () => {
    const { staffHandlers } = await import("./_staff.operations");
    const { customOrder, } = await customOrderIn(payload, "ready-to-ship");

    for (const trackingCode of ["ABC-1", "ABC-2"]) {
      await staffHandlers.setTrackingCode({
        errors: fixtureOperationErrors,
        input: { customOrderId: customOrder.id, trackingCode, },
        operation,
        req: await staffReq(payload, "employee"),
      });
    }
    const events = await eventsOf(payload, customOrder.id);

    assert.deepEqual(events.map(({ metadata, type, }) => ({ metadata, type, })), [
      { metadata: { correction: false, trackingCode: "ABC-1", }, type: "ready-to-ship", },
      { metadata: { correction: false, trackingCode: "ABC-2", }, type: "ready-to-ship", },
    ]);
  });

  test("balance <= 0 skips awaiting-balance", async () => {
    const { staffHandlers } = await import("./_staff.operations");
    const customer = await createFixtureCustomer(payload);
    const customOrder = await createFixtureCustomOrder(payload, {
      customer,
      depositAmount: 1_000_000,
      orderTotal: 1_000_000,
      status: "in-production",
    });

    await createFixtureCustomOrderPayment(payload, { customOrder, paidAmount: 1_000_000, purpose: "deposit", });
    const summary = await staffHandlers.transition({
      errors: fixtureOperationErrors,
      input: { customOrderId: customOrder.id, status: "awaiting-balance", },
      operation,
      req: await staffReq(payload, "employee"),
    });
    const events = await eventsOf(payload, customOrder.id);
    const outbox = await payload.count({
      collection: "outbox-events",
      overrideAccess: true,
      where: { and: [{ aggregate: { equals: "custom-order", }, }, { aggregateId: { equals: String(customOrder.id), }, }], },
    });

    assert.equal(summary.status, "ready-to-ship");
    assert.equal((await storedCustomOrder(payload, customOrder.id)).status, "ready-to-ship");
    assert.deepEqual(
      events.map(({ fromStatus, metadata, toStatus, type, }) => ({ fromStatus, metadata, toStatus, type, })),
      [{
        fromStatus: "in-production",
        metadata: { balance: 0, requested: "awaiting-balance", },
        toStatus: "ready-to-ship",
        type: "ready-to-ship",
      }],
    );
    assert.equal(outbox.totalDocs, 0);
  });

  test("replaceFile keeps history", async () => {
    const { replaceFileHandler } = await import("./_file-replacement.operations");
    const { customOrder, } = await customOrderIn(payload, "design-review");
    const original = await createFixtureFile(payload, customOrder);

    await replaceFileHandler({
      errors: fixtureOperationErrors,
      input: {
        customOrderId: customOrder.id,
        file: { contentBase64: REPLACEMENT_BYTES.toString("base64"), filename: "logo-v2.pdf", placementCode: "front", },
        fileId: original.id,
        reason: "فایل قبلی قابل چاپ نبود",
      },
      operation,
      req: await staffReq(payload, "employee"),
    });
    const files = await filesOf(payload, customOrder.id);
    const events = await eventsOf(payload, customOrder.id);
    const replacement = files.find(({ id, }) => id !== original.id);

    assert.deepEqual(
      files.map(({ active, id, replacementReason, uploadedBy, }) => ({ active, id, replacementReason, uploadedBy: uploadedBy.type, })),
      [
        { active: false, id: original.id, replacementReason: "فایل قبلی قابل چاپ نبود", uploadedBy: "customer", },
        { active: true, id: replacement?.id, replacementReason: null, uploadedBy: "staff", }
      ],
    );
    assert.ok(files[0]?.replacedAt);
    assert.deepEqual(
      events.map(({ metadata, note, type, }) => ({ metadata, note, type, })),
      [{
        metadata: { fileId: replacement?.id, placementCode: "front", previousFileId: original.id, },
        note: "فایل قبلی قابل چاپ نبود",
        type: "file-replaced",
      }],
    );
    // The uploader id is stored: the previous file keeps its customer, the new one names the staff member.
    assert.equal(files.find(({ id, }) => id === original.id)?.uploadedBy.actorId, "1");
    assert.ok(replacement?.uploadedBy.actorId);
  });

  test("download refused for other customer", async () => {
    const { customerHandlers } = await import("./_customer.operations");
    const { customer: owner, customOrder, } = await customOrderIn(payload, "deposit-paid");
    const other = await createFixtureCustomer(payload);
    const file = await createFixtureFile(payload, customOrder);

    await assert.rejects(
      customerHandlers.downloadFile({
        errors: fixtureOperationErrors,
        input: { customerId: other.id, fileId: file.id, },
        operation,
        req: await customerReq(payload, other.id),
      }),
      { status: 404, },
    );
    const own = await customerHandlers.downloadFile({
      errors: fixtureOperationErrors,
      input: { customerId: owner.id, fileId: file.id, },
      operation,
      req: await customerReq(payload, owner.id),
    });

    assert.equal(Buffer.from(own.contentBase64, "base64").toString(), PDF_BYTES.toString());
    assert.equal(own.mimeType, "application/pdf");
  });

  test("getStaffView carries the captured balance apart from the balance owed, the file metadata and the receiver", async () => {
    const { getStaffViewHandler } = await import("./_staff-view.operations");
    const { customer, customOrder, } = await customOrderIn(payload, "awaiting-balance");

    await createFixtureCustomOrderPayment(payload, { customOrder, paidAmount: customOrder.depositAmount, purpose: "deposit", });
    await createFixtureCustomOrderPayment(payload, { amount: 200_000, customOrder, paidAmount: 200_000, purpose: "balance", });
    const file = await createFixtureFile(payload, customOrder);
    const view = await getStaffViewHandler({
      errors: fixtureOperationErrors,
      input: { customOrderId: customOrder.id, },
      operation,
      req: await staffReq(payload, "employee"),
    });

    assert.equal(view.depositPaid, customOrder.depositAmount);
    assert.equal(view.balancePaid, 200_000);
    // The balance owed keeps its meaning: total − captured deposit.
    assert.equal(view.balanceAmount, customOrder.orderTotal - customOrder.depositAmount);
    assert.deepEqual(
      view.files.map(({ filename, id, mimeType, }) => ({ filename, id, mimeType, })),
      [{ filename: file.filename, id: file.id, mimeType: "application/pdf", }],
    );
    assert.deepEqual(view.receiver, {
      address: "تهران، تهران، خیابان آزمایش، پلاک 1",
      mobile: customer.phone,
      name: "مشتری آزمایشی",
      postalCode: "1234567890",
    });
    // The endpoint encodes the view; a schema with a one-way transform would throw here.
    assert.deepEqual((await z.encodeAsync(customOrderStaffViewSchema, view)).receiver, view.receiver);
    // The tabs of the form show these, so the panel does not get them a second time.
    for (const name of ["adjustmentTotal", "customer", "goodsTotal", "payments", "shippingAmount", "shippingMethod"]) {
      assert.ok(!(name in view), name);
    }
  });
}
