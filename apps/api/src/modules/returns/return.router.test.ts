import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { cmsError, cookieFor, errorBody, mockCms, send, writtenSession } from "../../../test/rpc-harness";

const cms = mockCms("returns.create", "returns.options");

const MB = 1_024 * 1_024;
const PNG = Uint8Array.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00]);
const JPEG = Uint8Array.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00]);
const HTML = new TextEncoder().encode("<html><script>alert(1)</script></html>");

const request = { description: "دوخت باز شده است", orderItemId: 5, quantity: 1, reason: "defect", };
const stored = {
  closedAt: null,
  createdAt: "2026-12-27T10:00:00.000Z",
  decidedAt: null,
  description: request.description,
  id: 9,
  item: { id: 5, title: "کالا", variantTitle: "مشکی", },
  outcome: null,
  photoIds: [21, 22],
  quantity: 1,
  reason: "defect",
  staffReply: null,
  status: "pending",
};
const options = {
  acceptedReasons: ["defect"],
  conditionText: "کالا باید استفاده نشده باشد.",
  deadline: "2027-01-03T20:29:59.999Z",
  items: [{ id: 5, refusal: null, returnableQuantity: 2, title: "کالا", variantTitle: "مشکی", }],
  refusal: null,
};

beforeEach(() => {
  cms.reset();
  captureLogs("api");
  cms.stub("returns.create", async () => stored);
  cms.stub("returns.options", async () => options);
});

function photo (content: Uint8Array<ArrayBuffer>, name = "photo.png", type = "image/png"): File {
  return new File([content], name, { type, });
}

/** A multipart request, as the browser sends it. */
function create (
  photos: File[], who: { clientAddress?: string; cookie?: string }, fields: object = request
): Promise<Response> {
  const form = new FormData();

  form.set("request", JSON.stringify(fields));
  for (const [index, file] of photos.entries()) form.set(`photos[${index}]`, file);

  return send("POST", "/orders/41/returns", { ...who, body: form, });
}

test("the options are asked for the signed-in customer", async () => {
  const response = await send("GET", "/orders/41/returns/options", { cookie: cookieFor(1_401), });

  assert.deepEqual(await response.json(), options);
  assert.deepEqual(cms.calls, [{ input: { customerId: 1_401, orderId: "41", }, operation: "returns.options", }]);
});

test("a request forwards its fields and each photo as base64, and nothing the browser says about a file", async () => {
  const response = await create([photo(PNG), photo(JPEG, "../../etc/passwd", "text/html")], { cookie: cookieFor(1_402), });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), stored);
  assert.deepEqual(cms.calls, [{
    input: {
      ...request,
      customerId: 1_402,
      orderId: "41",
      photos: [
        { contentBase64: Buffer.from(PNG).toString("base64"), },
        { contentBase64: Buffer.from(JPEG).toString("base64"), }
      ],
    },
    operation: "returns.create",
  }]);
});

test("a request without photos is possible", async () => {
  const response = await create([], { cookie: cookieFor(1_403), });

  assert.equal(response.status, 200);
  assert.deepEqual((cms.calls[0]?.input as { photos: unknown }).photos, []);
});

test("the ids of the session and the path win over the ones in the request text", async () => {
  await create([], { cookie: cookieFor(1_404), }, { ...request, customerId: 9, orderId: 8, });

  assert.deepEqual(cms.calls[0]?.input, { ...request, customerId: 1_404, orderId: "41", photos: [], });
});

test("one file that is not a photo refuses the whole request with a sentence for the customer", async () => {
  const response = await create([photo(PNG), photo(HTML)], { cookie: cookieFor(1_405), });

  assert.equal(response.status, 400);
  assert.equal((await errorBody(response)).message, "فقط عکس با فرمت JPEG، PNG یا WebP بفرستید.");
  assert.deepEqual(cms.calls, []);
});

test("a fourth photo, a photo over 5 MB and an empty file are refused before the CMS", async () => {
  const large = new Uint8Array(5 * MB + 1);

  large.set(PNG);
  const answers = [
    await create([photo(PNG), photo(PNG), photo(PNG), photo(PNG)], { cookie: cookieFor(1_406), }),
    await create([photo(large)], { cookie: cookieFor(1_406), }),
    await create([photo(new Uint8Array())], { cookie: cookieFor(1_406), })
  ];

  assert.deepEqual(answers.map((answer) => answer.status), [400, 400, 400]);
  assert.deepEqual(cms.calls, []);
});

test("three photos of exactly 5 MB pass", async () => {
  const largest = new Uint8Array(5 * MB);

  largest.set(PNG);
  const response = await create([photo(largest), photo(largest), photo(largest)], { cookie: cookieFor(1_407), });

  assert.equal(response.status, 200);
});

test("a guest cannot read the options or send a request", async () => {
  const read = await send("GET", "/orders/41/returns/options");
  const sent = await create([photo(PNG)], {});

  assert.deepEqual([read.status, sent.status], [401, 401]);
  assert.deepEqual(cms.calls, []);
});

test("a request that is no longer possible, and the order of another customer, keep the session", async () => {
  cms.stub("returns.create", async () => { throw cmsError("CONFLICT", 409); });
  const late = await create([], { cookie: cookieFor(1_408), });

  cms.stub("returns.create", async () => { throw cmsError("NOT_FOUND", 404); });
  const foreign = await create([], { cookie: cookieFor(1_408), });

  assert.deepEqual([late.status, foreign.status], [409, 404]);
  assert.deepEqual([writtenSession(late), writtenSession(foreign)], [null, null]);
});

test("the 11th request of one customer in 10 minutes is rate limited, from any address", async () => {
  const outcomes: number[] = [];

  for (let index = 0; index < 11; index += 1) {
    outcomes.push((await create([], { clientAddress: `10.14.9.${index}`, cookie: cookieFor(1_409), })).status);
  }

  assert.deepEqual(outcomes.slice(9), [200, 429]);
  assert.equal(cms.calls.length, 10);
});

test("the 11th request from one address in 10 minutes is rate limited across customers", async () => {
  const outcomes: number[] = [];

  for (let index = 0; index < 11; index += 1) {
    outcomes.push((await create([], { clientAddress: "10.14.10.1", cookie: cookieFor(14_100 + index), })).status);
  }

  assert.deepEqual(outcomes.slice(9), [200, 429]);
});
