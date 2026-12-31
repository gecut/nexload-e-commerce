import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir } from "node:fs/promises";
import test, { after } from "node:test";

import { cmsOperations } from "@repo/contracts/cms";
import { createLocalReq } from "payload";
import sharp from "sharp";
import * as z from "zod";

import type { Customer, Order, ProductVariant, Staff } from "../../generated/payload-types";

import {
  createFixtureCustomer,
  createFixtureOrder,
  createFixturePaidPayment,
  createFixtureStaff,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors as errors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();
const operation = undefined as never;
const DAY_MS = 24 * 60 * 60_000;

const hasStatus = (status: number) => (error: unknown) => (
  typeof error === "object" && error !== null && "status" in error && error.status === status
);

/** How many of the writes went through; every other one must have been refused with 409. */
function countWritten(results: PromiseSettledResult<unknown>[]): number {
  const refused = results.filter((result) => result.status === "rejected");

  for (const { reason } of refused) assert.ok(hasStatus(409)(reason), String(reason));

  return results.length - refused.length;
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { returnHandlers: handlers } = await import("@/modules/returns");
  const { orderHandlers } = await import("@/modules/orders");
  const { readIncome } = await import("@/admin/widgets/_income.service");
  const policyBefore = await database.findGlobal({ slug: "commerce-policy", depth: 0, overrideAccess: true, });

  const setReturns = (returns: Partial<NonNullable<typeof policyBefore.returns>>) => database.updateGlobal({
    context: { skipRevalidate: true, },
    data: {
      returns: {
        acceptedReasons: ["defect", "wrong-item", "size", "change-of-mind"],
        conditionText: "کالا باید سالم باشد.",
        enabled: true,
        excludedCategories: [],
        windowDays: 7,
        windowStartsAt: "delivered",
        ...returns,
      },
    },
    overrideAccess: true,
    slug: "commerce-policy",
  });

  await setReturns({});
  after(() => database.updateGlobal({
    context: { skipRevalidate: true, },
    data: { returns: policyBefore.returns, },
    overrideAccess: true,
    slug: "commerce-policy",
  }));

  const customerReq = async (customer: Customer): Promise<PayloadRequest> => {
    const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

    req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];
    req.headers = await customerAssertionHeaders(customer.id);

    return req;
  };

  const staffReq = async (staff: Staff): Promise<PayloadRequest> => {
    const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

    req.user = { ...staff, collection: "staff", } as PayloadRequest["user"];

    return req;
  };

  const admin = await createFixtureStaff(database, "admin");
  const support = await createFixtureStaff(database, "employee");

  const linesOf = async (order: Order) => (await database.find({
    collection: "order-items", depth: 0, overrideAccess: true, sort: "id", where: { order: { equals: order.id, }, },
  })).docs;

  const deliveredOrder = async (input: { customer?: Customer; finalAmount?: number; quantity?: number; variants?: ProductVariant[] } = {}) => {
    const customer = input.customer ?? await createFixtureCustomer(database);
    const variants = input.variants ?? [await createFixtureVariant(database, { stockQuantity: 9, })];
    const created = await createFixtureOrder(database, {
      customer,
      finalAmount: input.finalAmount,
      items: variants.map((variant) => ({ quantity: input.quantity ?? 1, variant, })),
      status: "delivered",
    });
    const order = await database.update({
      collection: "orders",
      context: { skipRevalidate: true, },
      data: { deliveredAt: new Date().toISOString(), },
      depth: 0,
      id: created.id,
      overrideAccess: true,
    });

    return { customer, items: await linesOf(order), order };
  };

  type Delivered = Awaited<ReturnType<typeof deliveredOrder>>;

  const create = async (
    { customer, items, order }: Delivered,
    input: { orderItemId?: number; photos?: Buffer[]; quantity?: number; reason?: "defect" | "size" } = {},
  ) => handlers.create({
    errors,
    input: {
      customerId: customer.id,
      description: "اندازه مناسب نیست",
      orderId: order.id,
      orderItemId: input.orderItemId ?? items[0]?.id ?? 0,
      photos: (input.photos ?? []).map((photo) => ({ contentBase64: photo.toString("base64"), })),
      quantity: input.quantity ?? 1,
      reason: input.reason ?? "size",
    },
    operation,
    req: await customerReq(customer),
  });

  const options = async ({ customer, order }: Pick<Delivered, "customer" | "order">) => handlers.options({
    errors, input: { customerId: customer.id, orderId: order.id, }, operation, req: await customerReq(customer),
  });

  const approve = async (returnId: number | string, staff = admin) => handlers.approve({
    errors, input: { returnId, staffReply: "کالا را بفرستید", }, operation, req: await staffReq(staff),
  });

  const reject = async (returnId: number | string, staff = admin) => handlers.reject({
    errors, input: { returnId, staffReply: "کالا استفاده شده است", }, operation, req: await staffReq(staff),
  });

  type Refund = NonNullable<Parameters<typeof handlers.close>[0]["input"]["refund"]>;

  const close = async (returnId: number | string, refund?: Refund, staff = admin) => handlers.close({
    errors, input: { outcome: "کالا رسید", refund, returnId, }, operation, req: await staffReq(staff),
  });

  const staffView = async (returnId: number | string, staff = admin) => handlers.getStaffView({
    errors, input: { returnId, }, operation, req: await staffReq(staff),
  });

  const transfer = (amount: number, transferredAt = new Date()): Refund => (
    { amount, reference: `TR-${randomUUID()}`, transferredAt: transferredAt.toISOString(), }
  );

  const eventsOf = async (type: string, aggregateId: number | string) => (await database.find({
    collection: "outbox-events", depth: 0, overrideAccess: true,
    where: { aggregateId: { equals: String(aggregateId), }, type: { equals: type, }, },
  })).docs.map((event) => event.payload);

  const refundsOf = async (order: Order) => (await database.find({
    collection: "order-refunds", depth: 0, overrideAccess: true, where: { "payment.order": { equals: order.id, }, },
  })).docs;

  const paidOrder = async (paidAmount = 500_000) => {
    const delivered = await deliveredOrder({ finalAmount: paidAmount, });
    const payment = await createFixturePaidPayment(database, { order: delivered.order, paidAmount, });

    return { ...delivered, payment };
  };

  const approvedRequest = async (delivered: Delivered) => {
    const { id } = await create(delivered);

    await approve(id);

    return id;
  };

  const photoDirectory = database.collections["return-photos"].config.upload.staticDir ?? "";
  const photoFiles = async () => (existsSync(photoDirectory) ? readdir(photoDirectory) : []);

  /** A JPEG that lies on its side and says so, with the owner and the place in its notes, as a phone writes it. */
  const phonePhoto = () => sharp({ create: { background: "#c04020", channels: 3, height: 40, width: 80, }, })
    .withExif({ IFD0: { Copyright: "SECRET-OWNER", }, IFD3: { GPSLatitudeRef: "N", }, })
    .withMetadata({ orientation: 6, })
    .jpeg()
    .toBuffer();

  const deletePhotos = (ids: (number | string)[]) => database.delete({
    collection: "return-photos", overrideAccess: true, where: { id: { in: ids, }, },
  });

  test("the options give the reasons, the condition, the deadline and what is left of each line", async () => {
    const delivered = await deliveredOrder({ quantity: 3, });

    await create(delivered, { quantity: 2, });
    const answer = await options(delivered);

    assert.equal(answer.refusal, null);
    assert.equal(answer.conditionText, "کالا باید سالم باشد.");
    assert.equal(answer.acceptedReasons.length, 4);
    assert.ok(new Date(answer.deadline ?? 0).getTime() > Date.now() + 6 * DAY_MS);
    assert.deepEqual(answer.items, [{
      id: delivered.items[0]?.id,
      refusal: null,
      returnableQuantity: 1,
      title: "محصول آزمایشی",
      variantTitle: "پیش‌فرض",
    }]);
    await z.encodeAsync(cmsOperations.returns.options.output, answer);
  });

  test("a request is stored for the customer and announced once to the shop", async () => {
    const delivered = await deliveredOrder();
    const created = await create(delivered);

    assert.equal(created.status, "pending");
    assert.equal(created.item.id, delivered.items[0]?.id);
    assert.equal(created.staffReply, null);
    assert.deepEqual(await eventsOf("return.requested", created.id), [{ orderId: delivered.order.id, returnId: created.id, }]);
    await z.encodeAsync(cmsOperations.returns.create.output, created);
  });

  test("staff and the customer read a request with the number of its order as its title", async () => {
    const delivered = await deliveredOrder();
    const { id } = await create(delivered);

    for (const user of [
      { ...admin, collection: "staff", },
      { ...support, collection: "staff", },
      { ...delivered.customer, collection: "customers", }
    ] as NonNullable<PayloadRequest["user"]>[]) {
      const request = await database.findByID({
        collection: "order-returns", depth: 0, id, overrideAccess: false, user,
      }) as { orderNumber?: unknown };

      assert.equal(request.orderNumber, delivered.order.number, user.collection);
    }
  });

  test("two requests for the last unit at the same moment leave one", async () => {
    const delivered = await deliveredOrder();
    const results = await Promise.allSettled([create(delivered), create(delivered)]);

    assert.equal(countWritten(results), 1);
    const stored = await database.count({
      collection: "order-returns", overrideAccess: true, where: { order: { equals: delivered.order.id, }, },
    });

    assert.equal(stored.totalDocs, 1);
  });

  test("a line of another order, too many units, a closed window and a reason that is not accepted are refused", async () => {
    const delivered = await deliveredOrder();
    const other = await deliveredOrder({ customer: delivered.customer, });

    await assert.rejects(create(delivered, { orderItemId: other.items[0]?.id, }), hasStatus(409));
    await assert.rejects(create(delivered, { quantity: 2, }), hasStatus(409));

    try {
      await setReturns({ acceptedReasons: ["defect"], });
      await assert.rejects(create(delivered, { reason: "size", }), hasStatus(409));
      await setReturns({ enabled: false, });
      await assert.rejects(create(delivered), hasStatus(409));
      assert.equal((await options(delivered)).refusal, "disabled");
    } finally {
      await setReturns({});
    }
    await database.update({
      collection: "orders", context: { skipRevalidate: true, }, id: delivered.order.id, overrideAccess: true,
      data: { deliveredAt: new Date(Date.now() - 9 * DAY_MS).toISOString(), },
    });
    await assert.rejects(create(delivered), hasStatus(409));
    assert.equal((await options(delivered)).refusal, "window-ended");
  });

  test("a product in a hidden child of an excluded category stays, and the other line of the order goes back", async () => {
    const category = (title: string, extra: { active?: boolean; parent?: number } = {}) => database.create({
      collection: "categories",
      context: { skipRevalidate: true, },
      data: { slug: `fixture-${randomUUID()}`, slugLock: false, title, ...extra, },
      overrideAccess: true,
    });
    const parent = await category("لباس زیر");
    const child = await category("جوراب", { active: false, parent: parent.id, });
    const [excluded, allowed] = [
      await createFixtureVariant(database, { stockQuantity: 5, }),
      await createFixtureVariant(database, { stockQuantity: 5, }),
    ];

    await database.create({
      collection: "product-categories",
      context: { skipRevalidate: true, },
      data: { category: child.id, product: typeof excluded.product === "number" ? excluded.product : excluded.product.id, },
      overrideAccess: true,
    });
    const delivered = await deliveredOrder({ variants: [excluded, allowed], });

    try {
      await setReturns({ excludedCategories: [parent.id], });
      const { items, refusal } = await options(delivered);

      assert.equal(refusal, null);
      assert.deepEqual(items.map((item) => item.refusal), ["excluded-category", null]);
      await assert.rejects(create(delivered, { orderItemId: delivered.items[0]?.id, }), hasStatus(409));
      await create(delivered, { orderItemId: delivered.items[1]?.id, });
    } finally {
      await setReturns({});
    }
  });

  test("after a rejection the customer can ask again, and not while a request is open or approved", async () => {
    const delivered = await deliveredOrder();
    const first = await create(delivered);

    await assert.rejects(create(delivered), hasStatus(409));
    const rejected = await reject(first.id);

    assert.equal(rejected.status, "rejected");
    assert.equal(rejected.staffReply, "کالا استفاده شده است");
    assert.ok(rejected.decidedAt);
    assert.deepEqual(await eventsOf("return.decided", first.id), [
      { orderId: delivered.order.id, returnId: first.id, status: "rejected", }
    ]);
    const second = await create(delivered);

    await approve(second.id);
    await assert.rejects(create(delivered), hasStatus(409));
    await close(second.id);
    await assert.rejects(create(delivered), hasStatus(409));
  });

  test("another customer finds neither the order nor its photos", async () => {
    const delivered = await deliveredOrder();
    const created = await create(delivered, { photos: [await phonePhoto()], });
    const stranger = await createFixtureCustomer(database);
    const photoId = created.photoIds[0] ?? 0;
    const download = async (customer: Customer) => handlers.downloadPhoto({
      errors, input: { customerId: customer.id, photoId, }, operation, req: await customerReq(customer),
    });

    try {
      await assert.rejects(options({ customer: stranger, order: delivered.order, }), hasStatus(404));
      await assert.rejects(create({ ...delivered, customer: stranger, }), hasStatus(404));
      await assert.rejects(download(stranger), hasStatus(404));
      assert.equal((await download(delivered.customer)).mimeType, "image/webp");
      // A signature of one customer does not open the data of another.
      await assert.rejects(handlers.downloadPhoto({
        errors, input: { customerId: delivered.customer.id, photoId, }, operation, req: await customerReq(stranger),
      }), hasStatus(403));
    } finally {
      await deletePhotos(created.photoIds);
    }
  });

  test("the photos of a request keep the order in which the customer chose them", async () => {
    const delivered = await deliveredOrder();
    const photo = (width: number) => sharp({ create: { background: "#c04020", channels: 3, height: 40, width, }, })
      .png()
      .toBuffer();
    const created = await create(delivered, { photos: [await photo(50), await photo(60), await photo(70)], });

    try {
      const { docs } = await database.find({
        collection: "return-photos", overrideAccess: true, where: { id: { in: created.photoIds, }, },
      });

      assert.deepEqual(created.photoIds.map((id) => docs.find((row) => row.id === id)?.width), [50, 60, 70]);
    } finally {
      await deletePhotos(created.photoIds);
    }
  });

  test("a photo is stored upright as WebP, without what the phone wrote into it", async () => {
    const delivered = await deliveredOrder();
    const original = await phonePhoto();

    assert.ok(original.includes("SECRET-OWNER"), "the sample must carry notes, or the test proves nothing");
    const created = await create(delivered, { photos: [original, original], });

    try {
      assert.equal(created.photoIds.length, 2);
      const { contentBase64, mimeType } = await handlers.downloadStaffPhoto({
        errors, input: { photoId: created.photoIds[0] ?? 0, }, operation, req: await staffReq(support),
      });
      const stored = Buffer.from(contentBase64, "base64");
      const metadata = await sharp(stored).metadata();

      assert.equal(mimeType, "image/webp");
      assert.deepEqual([metadata.format, metadata.width, metadata.height], ["webp", 40, 80]);
      assert.equal(metadata.exif, undefined);
      assert.equal(stored.includes("SECRET-OWNER"), false);
      const asCustomer = await customerReq(delivered.customer);

      await assert.rejects(handlers.downloadStaffPhoto({
        errors, input: { photoId: created.photoIds[0] ?? 0, }, operation, req: asCustomer,
      }), hasStatus(403));
    } finally {
      await deletePhotos(created.photoIds);
    }
  });

  test("a file that is no photo refuses the whole request and leaves neither a row nor a file", async () => {
    const delivered = await deliveredOrder();
    const good = await phonePhoto();
    const gif = await sharp(good).gif()
      .toBuffer();
    // Few bytes, and 56 million pixels in the memory of the server.
    const huge = await sharp({ create: { background: "#fff", channels: 3, height: 7_000, width: 8_000, }, }).png()
      .toBuffer();
    const before = new Set(await photoFiles());

    for (const bad of [
      Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"),
      Buffer.from("plain text"),
      gif,
      huge,
      good.subarray(0, Math.floor(good.length / 2)),
      Buffer.alloc(5 * 1_024 * 1_024 + 1),
    ]) {
      await assert.rejects(create(delivered, { photos: [good, bad], }), hasStatus(400));
    }
    assert.deepEqual((await photoFiles()).filter((name) => !before.has(name)), []);
    const stored = await database.count({
      collection: "order-returns", overrideAccess: true, where: { order: { equals: delivered.order.id, }, },
    });

    assert.equal(stored.totalDocs, 0);
  });

  test("only an admin decides and closes; support reads everything but the money", async () => {
    const delivered = await paidOrder();
    const { id } = await create(delivered);

    await assert.rejects(approve(id, support), hasStatus(403));
    await assert.rejects(reject(id, support), hasStatus(403));
    assert.deepEqual((await staffView(id)).actions, ["approve", "reject"]);
    await approve(id);
    await assert.rejects(close(id, undefined, support), hasStatus(403));
    await close(id, transfer(100_000));

    const forAdmin = await staffView(id);
    const forSupport = await staffView(id, support);

    assert.deepEqual(forAdmin.actions, []);
    assert.equal(forAdmin.refund?.amount, 100_000);
    assert.equal(forAdmin.refundableAmount, 400_000);
    assert.equal(forAdmin.decidedByName, "کارمند آزمایشی");
    assert.equal(forAdmin.closedByName, "کارمند آزمایشی");
    assert.deepEqual([forSupport.actions, forSupport.refund, forSupport.refundableAmount], [[], null, null]);
    assert.equal(forSupport.request.outcome, "کالا رسید");
    await z.encodeAsync(cmsOperations.returns.getStaffView.output, forAdmin);

    const asCustomer = await customerReq(delivered.customer);

    await assert.rejects(handlers.getStaffView({ errors, input: { returnId: id, }, operation, req: asCustomer, }), hasStatus(403));
    await assert.rejects(handlers.approve({
      errors, input: { returnId: id, staffReply: "بله", }, operation, req: asCustomer,
    }), hasStatus(403));
    await assert.rejects(staffView(2_000_000_000), hasStatus(404));
    await assert.rejects(approve(2_000_000_000), hasStatus(404));
  });

  test("each step works once, and only from the status before it", async () => {
    const { id } = await create(await deliveredOrder());

    await assert.rejects(close(id), hasStatus(409));
    assert.equal(countWritten(await Promise.allSettled([approve(id), reject(id)])), 1);
    assert.equal((await eventsOf("return.decided", id)).length, 1);
  });

  test("a close without money writes no refund and sends no message", async () => {
    const delivered = await paidOrder();
    const id = await approvedRequest(delivered);
    const closed = await close(id);

    assert.equal(closed.status, "closed");
    assert.ok(closed.closedAt);
    assert.deepEqual(await refundsOf(delivered.order), []);
    assert.equal((await eventsOf("return.decided", id)).length, 1, "the approval, and nothing for the end");
  });

  test("a close with money records one paid refund, and the order, the payment and the customer hear of it once", async () => {
    const delivered = await paidOrder(500_000);
    const id = await approvedRequest(delivered);
    const refund = transfer(200_000);

    assert.equal(countWritten(await Promise.allSettled([close(id, refund), close(id, transfer(200_000))])), 1);
    const [stored, ...others] = await refundsOf(delivered.order);
    const payment = await database.findByID({ collection: "payments", depth: 0, id: delivered.payment.id, overrideAccess: true, });
    const history = await database.find({
      collection: "order-events", depth: 0, overrideAccess: true, where: { order: { equals: delivered.order.id, }, },
    });

    assert.deepEqual(others, []);
    assert.deepEqual(
      [stored?.status, stored?.cause, stored?.amount, stored?.requestedBy],
      ["paid", "return", 200_000, admin.id],
    );
    assert.deepEqual([payment.refundedAmount, payment.status], [200_000, "partially-refunded"]);
    assert.deepEqual(history.docs.map(({ metadata, type }) => ({ metadata, type })), [
      { metadata: { refundId: stored?.id, stage: "settled", }, type: "refunded", }
    ]);
    assert.deepEqual(await eventsOf("refund.settled", stored?.id ?? 0), [
      { amount: 200_000, orderId: delivered.order.id, paymentId: payment.id, refundId: stored?.id, }
    ]);
    assert.deepEqual(await eventsOf("refund.opened", stored?.id ?? 0), [], "nobody is asked for a bank account");
  });

  test("a refund takes no more than the order still has, and a refused one leaves the request approved", async () => {
    const delivered = await paidOrder(500_000);
    const id = await approvedRequest(delivered);

    await assert.rejects(close(id, transfer(500_001)), hasStatus(409));
    // A refund that still waits for its transfer already claims its part.
    await database.create({
      collection: "order-refunds",
      data: { amount: 300_000, cause: "other", payment: delivered.payment.id, reason: "آزمایش", status: "pending", },
      overrideAccess: true,
    });
    assert.equal((await staffView(id)).refundableAmount, 200_000);
    await assert.rejects(close(id, transfer(200_001)), hasStatus(409));
    const view = await staffView(id);

    assert.deepEqual([view.request.status, view.request.outcome, view.refund], ["approved", null, null]);
    assert.equal((await refundsOf(delivered.order)).length, 1);
    await close(id, transfer(200_000));

    const unpaid = await deliveredOrder();

    await assert.rejects(close(await approvedRequest(unpaid), transfer(1)), hasStatus(409));
  });

  test("a tracking number pays one refund, also when two orders send it at the same moment", async () => {
    const ids = [await approvedRequest(await paidOrder()), await approvedRequest(await paidOrder())];
    const refund = transfer(100_000);

    assert.equal(countWritten(await Promise.allSettled(ids.map((id) => close(id, refund)))), 1);
    const later = await paidOrder();

    await assert.rejects(close(await approvedRequest(later), refund), hasStatus(409));
    assert.deepEqual(await refundsOf(later.order), []);
  });

  test("the start page counts the returned money once, on the day of the transfer", async () => {
    // Far in the future and at a random day, so that no other row of the shared database is near.
    const now = new Date(Date.UTC(2100, 0, 1, 9) + randomInt(0, 300_000) * DAY_MS);
    const req = await staffReq(admin);
    const returned = async () => (await readIncome(req, now)).map((window) => window.returned);

    await close(await approvedRequest(await paidOrder()), transfer(120_000, now));
    await close(await approvedRequest(await paidOrder()), transfer(30_000, new Date(now.getTime() - 3 * DAY_MS)));
    assert.deepEqual(await returned(), [120_000, 150_000, 150_000]);
  });

  test("the order offers a request exactly while the shop takes one, in the list and on its page", async () => {
    const delivered = await deliveredOrder();
    const open = await deliveredOrder({ customer: delivered.customer, });
    const actions = async () => {
      const input = { customerId: delivered.customer.id, };
      const req = await customerReq(delivered.customer);
      const list = await orderHandlers.listForCustomer({ errors, input: { ...input, page: 1, pageSize: 20, }, operation, req, });
      const page = await orderHandlers.getForCustomer({ errors, input: { ...input, orderId: delivered.order.id, }, operation, req, });

      return {
        list: Object.fromEntries(list.items.map((item) => [item.id, item.availableActions])),
        page: page.availableActions,
        returns: page.returns.map(({ status }) => status),
      };
    };

    assert.deepEqual(await actions(), {
      list: { [delivered.order.id]: ["request-return"], [open.order.id]: ["request-return"], },
      page: ["request-return"],
      returns: [],
    });
    await create(delivered);
    assert.deepEqual(await actions(), {
      list: { [delivered.order.id]: [], [open.order.id]: ["request-return"], },
      page: [],
      returns: ["pending"],
    });
  });
}
