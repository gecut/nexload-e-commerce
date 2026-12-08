import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { beforeEach, test } from "node:test";

import { captureLogs } from "@repo/observability/testing";
import { mock } from "bun:test";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { SESSION_COOKIE } from "../../shared/lib/session-cookie.util";
import { signSession } from "../../shared/lib/session.util";

type CmsCall = { input: unknown; operation: string };
type CmsStub = (input: unknown) => Promise<unknown>;

const cmsCalls: CmsCall[] = [];
const cmsStubs = new Map<string, CmsStub>();

/** The CMS is the API's outbound boundary: each operation records its input and answers from `cmsStubs`. */
function cmsOperation (operation: string) {
  return async (input: unknown) => {
    cmsCalls.push({ input, operation, });
    const stub = cmsStubs.get(operation);

    if (!stub) throw new Error(`No CMS stub for ${operation}`);

    return stub(input);
  };
}

mock.module(
  "../../shared/lib/cms.adapter", () => ({
    cms: {
      operations: {
        customOrders: {
          create: cmsOperation("customOrders.create"),
          getCatalog: cmsOperation("customOrders.getCatalog"),
          getForCustomer: cmsOperation("customOrders.getForCustomer"),
          listForCustomer: cmsOperation("customOrders.listForCustomer"),
        },
      },
    },
  })
);

const { rpcHandler, } = await import("../../routes/rpc");

const MB = 1_024 * 1_024;
const PNG = Uint8Array.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00]);
const EXE = Uint8Array.from([0x4D, 0x5A, 0x90, 0x00, 0x03, 0x00]);

const summary = {
  availableActions: ["pay-deposit"],
  createdAt: "2026-12-08T10:00:00.000Z",
  depositAmount: 1_500_000,
  depositDeadline: "2026-12-09T10:00:00.000Z",
  fabricTitle: "کتان",
  id: 31,
  modelTitle: "کلاه کپ",
  number: "NXC-00001001",
  orderTotal: 5_000_000,
  status: "awaiting-deposit",
  totalQuantity: 12,
};

/** Only the settings matter to the router: they carry the file rules. */
const catalog = {
  settings: { allowedFileExtensions: ["png", "jpeg", "pdf", "ai", "svg", "eps"], maxFileSizeMb: 20, },
};

function order (placements: { code: string; methodId: number }[] = []) {
  return {
    addressId: 1,
    colors: [{ code: "black", sizes: [{ quantity: 12, sizeId: 1, }], }],
    expectedDepositAmount: 1_500_000,
    expectedOrderTotal: 5_000_000,
    fabricId: 2,
    idempotencyKey: randomUUID(),
    modelId: 3,
    placements,
    shippingMethodId: 5,
  };
}

function cookieFor (userId: number): string {
  return `${SESSION_COOKIE}=${signSession({
    displayName: null,
    phone: "+989120000000",
    profileComplete: true,
    sessionVersion: 3,
    userId,
  })}`;
}

beforeEach(() => {
  cmsCalls.length = 0;
  cmsStubs.clear();
  cmsStubs.set("customOrders.getCatalog", async () => catalog);
  cmsStubs.set("customOrders.create", async () => summary);
  captureLogs("api");
});

async function send (
  path: string,
  init: { body?: RequestInit["body"]; clientAddress?: string; cookie?: string; json?: unknown; method?: string }
): Promise<Response> {
  const headers = new Headers();

  if (init.cookie) headers.set("cookie", init.cookie);
  if (init.json !== undefined) headers.set("content-type", "application/json");
  const { response, } = await rpcHandler.handle(
    new Request(
      `http://localhost/rpc${path}`, {
        body: init.json === undefined ? init.body : JSON.stringify(init.json),
        headers,
        method: init.method ?? "POST",
      }
    ), { context: { clientAddress: init.clientAddress ?? "127.0.0.1", }, prefix: "/rpc", }
  );

  assert.ok(response);

  return response;
}

/** A multipart create: the order as JSON text and one file per placement code. */
function createWithFiles (
  body: unknown, files: Record<string, File>, options: { clientAddress?: string; cookie: string }
): Promise<Response> {
  const form = new FormData();

  form.set("order", JSON.stringify(body));
  for (const [code, file] of Object.entries(files)) form.set(`files[${code}]`, file);

  return send("/custom-orders", { ...options, body: form, });
}

async function errorBody (response: Response): Promise<{ code: string; data?: unknown; message: string }> {
  return await response.json() as { code: string; data?: unknown; message: string };
}

test("create without a session answers UNAUTHORIZED and calls no CMS operation", async () => {
  const response = await send("/custom-orders", { json: { order: JSON.stringify(order()), }, });

  assert.equal(response.status, 401);
  assert.equal((await errorBody(response)).code, "UNAUTHORIZED");
  assert.deepEqual(cmsCalls, []);
});

test("the 11th create of one customer in 10 minutes is rate limited", async () => {
  const cookie = cookieFor(71);
  const outcomes: string[] = [];

  for (let index = 0; index < 11; index += 1) {
    const response = await send("/custom-orders", { clientAddress: `10.0.71.${index}`, cookie, json: { order: JSON.stringify(order()), }, });

    outcomes.push(response.ok ? "ok" : (await errorBody(response)).code);
  }

  assert.deepEqual(outcomes.slice(9), ["ok", "RATE_LIMITED"]);
  assert.equal(cmsCalls.filter((call) => call.operation === "customOrders.create").length, 10);
});

test("the 11th create from one client address in 10 minutes is rate limited across customers", async () => {
  const outcomes: string[] = [];

  for (let index = 0; index < 11; index += 1) {
    const response = await send("/custom-orders", {
      clientAddress: "10.0.72.1",
      cookie: cookieFor(720 + index),
      json: { order: JSON.stringify(order()), },
    });

    outcomes.push(response.ok ? "ok" : (await errorBody(response)).code);
  }

  assert.deepEqual(outcomes.slice(9), ["ok", "RATE_LIMITED"]);
});

test("a plain-hat order without placements reaches the CMS with no files and without a catalog read", async () => {
  const body = order();
  const response = await send("/custom-orders", { cookie: cookieFor(73), json: { order: JSON.stringify(body), }, });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), summary);
  assert.deepEqual(cmsCalls, [{ input: { ...body, customerId: 73, files: [], }, operation: "customOrders.create", }]);
});

test("a multipart create forwards each checked file base64-encoded with its placement code", async () => {
  const body = order([{ code: "front", methodId: 4, }]);
  const response = await createWithFiles(
    body, { front: new File([PNG], "logo.png", { type: "image/png", }), }, { cookie: cookieFor(74), }
  );

  assert.equal(response.status, 200);
  assert.deepEqual(cmsCalls, [
    { input: {}, operation: "customOrders.getCatalog", },
    {
      input: {
        ...body,
        customerId: 74,
        files: [{ contentBase64: Buffer.from(PNG).toString("base64"), filename: "logo.png", placementCode: "front", }],
      },
      operation: "customOrders.create",
    }
  ]);
});

test("a PNG renamed from an EXE is refused with the corrupt-or-unsafe message before the CMS create", async () => {
  const response = await createWithFiles(
    order([{ code: "front", methodId: 4, }]), { front: new File([EXE], "logo.png"), }, { cookie: cookieFor(75), }
  );

  assert.equal(response.status, 400);
  assert.equal((await errorBody(response)).message, "فایل خراب یا ناامن است");
  assert.equal(cmsCalls.some((call) => call.operation === "customOrders.create"), false);
});

test("a 21 MB file is refused with the size message in Persian digits", async () => {
  const large = new Uint8Array(21 * MB);

  large.set(PNG);
  const response = await createWithFiles(
    order([{ code: "front", methodId: 4, }]), { front: new File([large], "logo.png"), }, { cookie: cookieFor(76), }
  );

  assert.equal(response.status, 400);
  assert.equal((await errorBody(response)).message, "حجم فایل بیشتر از ۲۰ مگابایت است");
});

test("a file with an extension the settings do not allow is refused with the format message", async () => {
  const response = await createWithFiles(
    order([{ code: "front", methodId: 4, }]), { front: new File([EXE], "logo.exe"), }, { cookie: cookieFor(77), }
  );

  assert.equal(response.status, 400);
  assert.equal((await errorBody(response)).message, "فرمت فایل مجاز نیست");
});

test("a selected placement without a file and a file for an unselected placement are BAD_REQUEST", async () => {
  const missing = await createWithFiles(
    order([{ code: "front", methodId: 4, }, { code: "back", methodId: 4, }]),
    { front: new File([PNG], "logo.png"), },
    { cookie: cookieFor(78), }
  );
  const unknown = await createWithFiles(
    order([{ code: "front", methodId: 4, }]),
    { front: new File([PNG], "logo.png"), side: new File([PNG], "side.png"), },
    { cookie: cookieFor(78), }
  );

  assert.equal(missing.status, 400);
  assert.equal(unknown.status, 400);
  assert.deepEqual(cmsCalls, []);
});

test("a CMS price conflict reaches the client with its quote", async () => {
  const conflict = {
    quote: { kind: "below-minimum", minimumOrderQuantity: 24, totalQuantity: 12, },
    reason: "price-changed",
  };

  cmsStubs.set("customOrders.create", async () => {
    throw new CMSOperationError({ code: "CONFLICT", data: conflict, defined: true, message: "Price changed", status: 409, });
  });
  const response = await send("/custom-orders", { cookie: cookieFor(79), json: { order: JSON.stringify(order()), }, });
  const body = await errorBody(response);

  assert.equal(response.status, 409);
  assert.equal(body.code, "CONFLICT");
  assert.deepEqual(body.data, conflict);
});

test("CMS error data stays private when the procedure declares no data for the code", async () => {
  cmsStubs.set("customOrders.getForCustomer", async () => {
    throw new CMSOperationError({ code: "NOT_FOUND", data: { internal: "row 31", }, defined: true, message: "Missing", status: 404, });
  });
  const response = await send("/custom-orders/31", { cookie: cookieFor(80), method: "GET", });
  const body = await errorBody(response);

  assert.equal(response.status, 404);
  assert.equal(body.code, "NOT_FOUND");
  assert.equal(body.data, undefined);
});
