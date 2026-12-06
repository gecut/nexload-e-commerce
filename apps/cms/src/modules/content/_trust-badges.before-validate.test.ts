import assert from "node:assert/strict";
import test from "node:test";

import { APIError } from "payload";

import { mergedTrust, validateTrustBadgePairs } from "./_trust-badges.before-validate";

type HookArgs = Parameters<typeof validateTrustBadgePairs>[0];

const savedPair = { enamadCode: "saved-code", enamadId: "saved-id", };

function runHook(data: Record<string, unknown>, originalDoc: Record<string, unknown>,): unknown {
  return validateTrustBadgePairs({ data, originalDoc, } as unknown as HookArgs,);
}

test("an id-only update over a saved complete pair merges into a complete pair", () => {
  assert.deepEqual(mergedTrust({ trust: { enamadId: "new-id", }, }, { trust: savedPair, },), {
    enamadCode: "saved-code",
    enamadId: "new-id",
  },);
});

test("an id-only update over a saved complete pair is accepted by the hook", () => {
  const data = { trust: { enamadId: "new-id", }, };

  assert.equal(runHook(data, { trust: savedPair, },), data,);
});

test("clearing only the code over a saved complete pair merges into a half pair", () => {
  assert.deepEqual(mergedTrust({ trust: { enamadCode: null, }, }, { trust: savedPair, },), {
    enamadCode: null,
    enamadId: "saved-id",
  },);
});

test("clearing only the code over a saved complete pair is rejected with status 400", () => {
  assert.throws(
    () => runHook({ trust: { enamadCode: null, }, }, { trust: savedPair, },),
    (error: unknown) => error instanceof APIError && error.status === 400,
  );
});

test("an update without trust has nothing to merge", () => {
  assert.equal(mergedTrust({ storeName: "x", }, { trust: savedPair, },), null,);
});

test("an update without trust passes the hook untouched", () => {
  const data = { storeName: "x", };

  assert.equal(runHook(data, { trust: savedPair, },), data,);
});

test("clearing both fields of a pair is accepted by the hook", () => {
  const data = { trust: { enamadCode: null, enamadId: null, }, };

  assert.equal(runHook(data, { trust: savedPair, },), data,);
});
