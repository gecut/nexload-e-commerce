import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { cmsError, cookieFor, errorBody, mockCms, send } from "../../../test/rpc-harness";

const cms = mockCms("stockAlerts.create", "stockAlerts.list", "stockAlerts.remove");

beforeEach(() => {
  cms.reset();
  captureLogs("api");
  cms.stub("stockAlerts.create", async () => ({ variantIds: [11, 12], }));
  cms.stub("stockAlerts.list", async () => ({ variantIds: [11], }));
  cms.stub("stockAlerts.remove", async () => ({ variantIds: [], }));
});

test("each alert call works on the signed-in customer and answers the whole list", async () => {
  const cookie = cookieFor(1_201);
  const listed = await send("GET", "/stock-alerts", { cookie, });
  const created = await send("POST", "/stock-alerts", { cookie, json: { variantId: 12, }, });
  const removed = await send("DELETE", "/stock-alerts/12", { cookie, });

  assert.deepEqual(await listed.json(), { variantIds: [11], });
  assert.deepEqual(await created.json(), { variantIds: [11, 12], });
  assert.deepEqual(await removed.json(), { variantIds: [], });
  assert.deepEqual(cms.calls, [
    { input: { customerId: 1_201, }, operation: "stockAlerts.list", },
    { input: { customerId: 1_201, variantId: 12, }, operation: "stockAlerts.create", },
    { input: { customerId: 1_201, variantId: "12", }, operation: "stockAlerts.remove", }
  ]);
});

test("a customer id in the body never replaces the one of the session", async () => {
  await send("POST", "/stock-alerts", { cookie: cookieFor(1_202), json: { customerId: 9, variantId: 12, }, });

  assert.deepEqual(cms.calls[0]?.input, { customerId: 1_202, variantId: 12, });
});

test("a guest cannot list, save or remove an alert", async () => {
  const statuses = [
    (await send("GET", "/stock-alerts")).status,
    (await send("POST", "/stock-alerts", { json: { variantId: 12, }, })).status,
    (await send("DELETE", "/stock-alerts/12")).status
  ];

  assert.deepEqual(statuses, [401, 401, 401]);
  assert.deepEqual(cms.calls, []);
});

test("a refused alert tells the client why", async () => {
  cms.stub("stockAlerts.create", async () => { throw cmsError("CONFLICT", 409, { reason: "too-many", }); });
  const response = await send("POST", "/stock-alerts", { cookie: cookieFor(1_203), json: { variantId: 12, }, });
  const body = await errorBody(response);

  assert.equal(response.status, 409);
  assert.equal(body.code, "CONFLICT");
  assert.deepEqual(body.data, { reason: "too-many", });
});

test("the 31st alert of one customer in 10 minutes is rate limited, from any address", async () => {
  const outcomes: number[] = [];

  for (let index = 0; index < 31; index += 1) {
    const response = await send("POST", "/stock-alerts", {
      clientAddress: `10.12.4.${index}`, cookie: cookieFor(1_204), json: { variantId: index + 1, },
    });

    outcomes.push(response.status);
  }

  assert.deepEqual(outcomes.slice(29), [200, 429]);
  assert.equal(cms.calls.length, 30);
});

test("the 61st alert from one address in 10 minutes is rate limited across customers", async () => {
  const outcomes: number[] = [];

  for (let index = 0; index < 61; index += 1) {
    const response = await send("POST", "/stock-alerts", {
      clientAddress: "10.12.5.1", cookie: cookieFor(12_050 + index), json: { variantId: 1, },
    });

    outcomes.push(response.status);
  }

  assert.deepEqual(outcomes.slice(59), [200, 429]);
});
