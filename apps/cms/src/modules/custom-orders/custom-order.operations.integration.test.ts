import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import { configurationSnapshotSchema } from "@repo/schema/custom-orders/configuration-snapshot";
import { quoteCustomOrder } from "@repo/schema/custom-orders/pricing";
import { createLocalReq, initTransaction, killTransaction } from "payload";

import type { Address, Customer, ShippingMethod } from "../../generated/payload-types";

import {
  createFixtureAddress,
  createFixtureCustomer,
  createFixtureCustomOrder,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;
const requestURL = "http://localhost:3000/api/commerce/custom-orders/catalog";
const FIXTURE_CONTEXT = { skipRevalidate: true, } as const;
// A free-shipping threshold far above any order here, so a store-wide threshold never applies.
const NEVER_FREE = 100_000_000;

/** A literal 1×1 transparent PNG. */
const ONE_PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);
const PDF_BYTES = Buffer.from("%PDF-1.4\n%fixture artwork\n");

type CatalogFixture = Awaited<ReturnType<typeof createCatalogFixture>>;

async function serviceReq(database: Payload, customerId?: number): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  if (customerId !== undefined) req.headers = await customerAssertionHeaders(customerId);
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];
  (req as { url?: string }).url = requestURL;

  return req;
}

/**
 * One orderable model: a 1,000 cm bolt of 500,000 Toman, 100 cm per hat, 100,000 Toman labour, a minimum of 10,
 * an available black and an unavailable red colour, sizes S and M, and a front placement at 20,000 Toman per hat.
 */
async function createCatalogFixture(database: Payload) {
  const suffix = randomUUID();
  const image = await database.create({
    collection: "media",
    context: FIXTURE_CONTEXT,
    data: { alt: "تصویر آزمایشی", },
    file: { data: ONE_PIXEL_PNG, mimetype: "image/png", name: `fixture-${suffix}.png`, size: ONE_PIXEL_PNG.length, },
    overrideAccess: true,
  });
  const small = await createSize(database, "S");
  const medium = await createSize(database, "M");
  const method = await database.create({
    collection: "decoration-methods",
    context: FIXTURE_CONTEXT,
    data: { active: true, title: "گلدوزی", unitPrice: 20_000, },
    overrideAccess: true,
  });
  const fabric = await database.create({
    collection: "fabrics",
    context: FIXTURE_CONTEXT,
    data: {
      active: true,
      boltLengthCm: 1_000,
      boltPrice: 500_000,
      colors: [
        { available: true, code: "black", hex: "#000000", title: "مشکی", },
        { available: false, code: "red", hex: "#ff0000", title: "قرمز", }
      ],
      title: `پارچه ${suffix}`,
    },
    overrideAccess: true,
  });
  const model = await database.create({
    collection: "hat-models",
    context: FIXTURE_CONTEXT,
    data: {
      active: true,
      allowedFabrics: [fabric.id],
      allowedSizes: [small.id, medium.id],
      consumptionCm: 100,
      image: image.id,
      laborPrice: 100_000,
      minimumOrderQuantity: 10,
      placements: [{ allowedMethods: [method.id], code: "front", title: "جلو", }],
      slug: `model-${suffix}`,
      slugLock: false,
      title: `مدل ${suffix}`,
    },
    overrideAccess: true,
  });
  const shipping = await createShippingMethod(database, "custom-order");

  return { fabric, medium, method, model, shipping, small, };
}

function createSize(database: Payload, title: string) {
  return database.create({
    collection: "hat-sizes",
    context: FIXTURE_CONTEXT,
    data: { active: true, title, },
    overrideAccess: true,
  });
}

function createShippingMethod(database: Payload, availableIn: ShippingMethod["availableIn"]): Promise<ShippingMethod> {
  return database.create({
    collection: "shipping-methods",
    context: FIXTURE_CONTEXT,
    data: {
      active: true,
      availableIn,
      code: `fixture-${randomUUID()}`,
      deliveryEstimate: "۷ روز",
      freeAbove: NEVER_FREE,
      paymentMode: "prepaid",
      price: 50_000,
      provider: "post",
      title: "پست",
    },
    overrideAccess: true,
  });
}

async function getCatalog(database: Payload) {
  const { getCatalogHandler } = await import("./catalog.operations");

  return getCatalogHandler({ errors: fixtureOperationErrors, input: {}, operation, req: await serviceReq(database), });
}

/** The quote the storefront shows for 6 S + 6 M black hats, with or without the front placement. */
async function expectedQuote(database: Payload, fixture: CatalogFixture, withPlacement: boolean) {
  const { settings, } = await getCatalog(database);
  const quote = quoteCustomOrder({
    colors: [{ colorCode: "black", quantity: 12, }],
    config: {
      depositRateBasisPoints: settings.depositRateBasisPoints,
      fullBoltDiscountBasisPoints: settings.fullBoltDiscountBasisPoints,
      quantityTiers: settings.quantityTiers,
      tax: settings.tax,
    },
    fabric: { boltLengthCm: fixture.fabric.boltLengthCm, boltPrice: fixture.fabric.boltPrice, },
    model: { consumptionCm: 100, laborPrice: 100_000, minimumOrderQuantity: 10, },
    placementUnitPrices: withPlacement ? [fixture.method.unitPrice] : [],
  });

  if (quote.kind !== "quote") throw new Error("The fixture order is below the model minimum");

  return quote;
}

async function createOrder(
  database: Payload,
  input: {
    address: Address
    customer: Customer
    expected: { depositAmount: number; orderTotal: number }
    fixture: CatalogFixture
    idempotencyKey?: string
    withPlacement: boolean
  },
) {
  const { createCustomOrder } = await import("./_create.operations");
  const { fixture, } = input;

  return createCustomOrder({
    errors: fixtureOperationErrors,
    files: input.withPlacement ? [{ data: PDF_BYTES, filename: "logo.pdf", placementCode: "front", }] : [],
    input: {
      addressId: input.address.id,
      colors: [{
        code: "black",
        sizes: [{ quantity: 6, sizeId: fixture.small.id, }, { quantity: 6, sizeId: fixture.medium.id, }],
      }],
      customerId: input.customer.id,
      expectedDepositAmount: input.expected.depositAmount,
      expectedOrderTotal: input.expected.orderTotal,
      fabricId: fixture.fabric.id,
      idempotencyKey: input.idempotencyKey ?? randomUUID(),
      modelId: fixture.model.id,
      placements: input.withPlacement ? [{ code: "front", methodId: fixture.method.id, }] : [],
      shippingMethodId: fixture.shipping.id,
    },
    req: await serviceReq(database, input.customer.id),
  });
}

async function customerWithAddress(database: Payload) {
  const customer = await createFixtureCustomer(database);
  const address = await createFixtureAddress(database, customer);

  return { address, customer, };
}

async function filesOf(database: Payload, customOrderId: number | string) {
  const result = await database.find({
    collection: "custom-order-files",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    where: { customOrder: { equals: customOrderId, }, },
  });

  return result.docs;
}

async function storedFileNames(database: Payload): Promise<Set<string>> {
  const { staticDir, } = database.collections["custom-order-files"].config.upload;

  if (!staticDir || !existsSync(staticDir)) return new Set();

  return new Set(await readdir(staticDir));
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("create is idempotent per key", async () => {
    const fixture = await createCatalogFixture(payload);
    const { address, customer, } = await customerWithAddress(payload);
    const quote = await expectedQuote(payload, fixture, true);
    const idempotencyKey = randomUUID();
    const input = { address, customer, expected: quote, fixture, idempotencyKey, withPlacement: true, };

    const first = await createOrder(payload, input);
    const second = await createOrder(payload, input);
    const orders = await payload.find({
      collection: "custom-orders",
      depth: 0,
      overrideAccess: true,
      where: { customer: { equals: customer.id, }, },
    });

    assert.equal(second.id, first.id);
    assert.equal(orders.totalDocs, 1);
    assert.equal((await filesOf(payload, first.id)).length, 1);
    assert.deepEqual(
      { depositAmount: first.depositAmount, orderTotal: first.orderTotal, status: first.status, totalQuantity: first.totalQuantity, },
      { depositAmount: quote.depositAmount, orderTotal: quote.orderTotal, status: "awaiting-deposit", totalQuantity: 12, },
    );
  });

  test("create refuses when expected totals differ", async () => {
    const fixture = await createCatalogFixture(payload);
    const { address, customer, } = await customerWithAddress(payload);
    const quote = await expectedQuote(payload, fixture, true);

    await assert.rejects(
      createOrder(payload, {
        address,
        customer,
        expected: { depositAmount: quote.depositAmount, orderTotal: quote.orderTotal + 1, },
        fixture,
        withPlacement: true,
      }),
      (error: unknown) => {
        const { data, status, } = error as { data: { quote: { orderTotal: number }; reason: string }; status: number };

        assert.deepEqual(
          { orderTotal: data.quote.orderTotal, reason: data.reason, status, },
          { orderTotal: quote.orderTotal, reason: "price-changed", status: 409, },
        );

        return true;
      },
    );
  });

  test("snapshot survives catalog edit", async () => {
    const fixture = await createCatalogFixture(payload);
    const { address, customer, } = await customerWithAddress(payload);
    const quote = await expectedQuote(payload, fixture, true);
    const summary = await createOrder(payload, { address, customer, expected: quote, fixture, withPlacement: true, });
    const before = await payload.findByID({ collection: "custom-orders", depth: 0, id: summary.id, overrideAccess: true, });

    await payload.update({
      collection: "hat-models",
      context: FIXTURE_CONTEXT,
      data: { laborPrice: 150_000, title: `مدل تغییریافته ${randomUUID()}`, },
      id: fixture.model.id,
      overrideAccess: true,
    });
    await payload.update({
      collection: "decoration-methods",
      context: FIXTURE_CONTEXT,
      data: { title: "چاپ", unitPrice: 40_000, },
      id: fixture.method.id,
      overrideAccess: true,
    });
    const after = await payload.findByID({ collection: "custom-orders", depth: 0, id: summary.id, overrideAccess: true, });

    assert.deepEqual(after.configurationSnapshot, before.configurationSnapshot);
    assert.equal(after.orderTotal, quote.orderTotal);
    assert.equal(summary.modelTitle, fixture.model.title);
  });

  test("number format NXC-00000001 then 00000002", async () => {
    const fixture = await createCatalogFixture(payload);
    const { address, customer, } = await customerWithAddress(payload);
    const quote = await expectedQuote(payload, fixture, false);

    const first = await createOrder(payload, { address, customer, expected: quote, fixture, withPlacement: false, });
    const second = await createOrder(payload, { address, customer, expected: quote, fixture, withPlacement: false, });

    assert.match(first.number, /^NXC-\d{8}$/u);
    assert.match(second.number, /^NXC-\d{8}$/u);
    assert.equal(Number(second.number.slice(4)), Number(first.number.slice(4)) + 1);
  });

  test("zero placements creates order without files", async () => {
    const fixture = await createCatalogFixture(payload);
    const { address, customer, } = await customerWithAddress(payload);
    const quote = await expectedQuote(payload, fixture, false);

    const summary = await createOrder(payload, { address, customer, expected: quote, fixture, withPlacement: false, });
    const order = await payload.findByID({ collection: "custom-orders", depth: 0, id: summary.id, overrideAccess: true, });
    const events = await payload.find({
      collection: "custom-order-events",
      depth: 0,
      overrideAccess: true,
      where: { customOrder: { equals: summary.id, }, },
    });

    assert.equal((await filesOf(payload, summary.id)).length, 0);
    assert.deepEqual(configurationSnapshotSchema.parse(order.configurationSnapshot).placements, []);
    assert.equal(order.shippingAmount, 50_000);
    assert.deepEqual(events.docs.map(({ toStatus, type, }) => ({ toStatus, type, })), [{ toStatus: "awaiting-deposit", type: "placed", }]);
  });

  test("files rolled back on conflict", async () => {
    const fixture = await createCatalogFixture(payload);
    const { address, customer, } = await customerWithAddress(payload);
    const quote = await expectedQuote(payload, fixture, true);
    const namesBefore = await storedFileNames(payload);

    await assert.rejects(
      createOrder(payload, {
        address,
        customer,
        expected: { depositAmount: quote.depositAmount + 1, orderTotal: quote.orderTotal, },
        fixture,
        withPlacement: true,
      }),
      { status: 409, },
    );
    const orders = await payload.find({
      collection: "custom-orders",
      depth: 0,
      overrideAccess: true,
      where: { customer: { equals: customer.id, }, },
    });

    assert.equal(orders.totalDocs, 0);
    assert.deepEqual([...await storedFileNames(payload)].filter((name) => !namesBefore.has(name)), []);

    // A file written inside a transaction that then rolls back is deleted from disk again.
    const { stageArtworkFile, } = await import("./_file.service");
    const { cleanupStagedFiles, stagedFiles, } = await import("@/shared/lib");
    const customOrder = await createFixtureCustomOrder(payload, { customer, });
    const req = await serviceReq(payload, customer.id);

    await initTransaction(req);
    const staged = stagedFiles(req, "custom-order-files");

    await stageArtworkFile(req, staged, {
      customOrderId: customOrder.id,
      extension: "pdf",
      upload: { data: PDF_BYTES, filename: "logo.pdf", placementCode: "front", },
      uploadedBy: { id: String(customer.id), name: "مشتری آزمایشی", type: "customer", },
    });
    const written = path.join(staged.directory, staged.names[0] ?? "");

    assert.equal(existsSync(written), true);
    await killTransaction(req);
    await cleanupStagedFiles(staged);

    assert.equal(existsSync(written), false);
    assert.equal((await filesOf(payload, customOrder.id)).length, 0);
  });

  test("the catalog gives a method without its own free-shipping threshold the one of the shop", async () => {
    const own = await createShippingMethod(payload, "custom-order");
    const inherited = await createShippingMethod(payload, "custom-order");

    await payload.update({ collection: "shipping-methods", context: FIXTURE_CONTEXT, data: { freeAbove: null, }, id: inherited.id, overrideAccess: true, });
    const before = await payload.findGlobal({ overrideAccess: true, slug: "commerce-policy", });

    try {
      await payload.updateGlobal({ context: FIXTURE_CONTEXT, data: { shipping: { freeShippingThreshold: 7_000_000, }, }, overrideAccess: true, slug: "commerce-policy", });
      const { shippingMethods, } = await getCatalog(payload);
      const freeAbove = (id: number) => shippingMethods.find((method) => method.id === id)?.freeAbove;

      assert.equal(freeAbove(inherited.id), 7_000_000);
      assert.equal(freeAbove(own.id), NEVER_FREE);
    } finally {
      await payload.updateGlobal({ context: FIXTURE_CONTEXT, data: { shipping: before.shipping, }, overrideAccess: true, slug: "commerce-policy", });
    }
  });

  test("catalog hides custom-order-incompatible shipping", async () => {
    const fixture = await createCatalogFixture(payload);
    const storefrontOnly = await createShippingMethod(payload, "storefront");
    const both = await createShippingMethod(payload, "both");

    const catalog = await getCatalog(payload);
    const offered = new Set(catalog.shippingMethods.map(({ id, }) => id));
    const fabric = catalog.fabrics.find(({ id, }) => id === fixture.fabric.id);

    assert.equal(offered.has(fixture.shipping.id), true);
    assert.equal(offered.has(both.id), true);
    assert.equal(offered.has(storefrontOnly.id), false);
    assert.deepEqual(fabric?.colors.map(({ code, }) => code), ["black"]);
    assert.equal(catalog.models.some(({ id, }) => id === fixture.model.id), true);
  });
}
