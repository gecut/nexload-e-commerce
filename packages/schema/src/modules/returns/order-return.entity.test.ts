import assert from "node:assert/strict";
import test from "node:test";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { optionsOf, wordsAsOptions } from "../../shared/lib/select-options.util";
import { commercePolicyEntity } from "../settings/index";
import {
  orderReturnBounds,
  returnReasonLabels,
  returnReasons,
  returnStatuses,
  returnStatusLabels
} from "./labels.constants";
import { orderReturnEntity } from "./order-return.entity";
import { returnPhotoEntity } from "./photo.entity";

const PERSIAN_LETTER = /[\u0600-\u06ff]/u;
const { fields, } = orderReturnEntity;

test("every return status and reason has a Persian word", () => {
  for (const status of returnStatuses) assert.match(returnStatusLabels[status], PERSIAN_LETTER);
  for (const reason of returnReasons) assert.match(returnReasonLabels[reason], PERSIAN_LETTER);
});

test("the return selects show the words of the maps", () => {
  assert.deepEqual(optionsOf(orderReturnEntity, "status"), wordsAsOptions(returnStatuses, returnStatusLabels));
  assert.deepEqual(optionsOf(orderReturnEntity, "reason"), wordsAsOptions(returnReasons, returnReasonLabels));
});

test("the shop settings offer the same reasons as the request", () => {
  const { schema, } = commercePolicyEntity.fields.returns;

  assert.equal(schema.safeParse({ acceptedReasons: [...returnReasons], }).success, true);
  assert.equal(schema.safeParse({ acceptedReasons: ["lost"], }).success, false);
});

test("a request needs a whole quantity of at least one", () => {
  assert.equal(fields.quantity.schema.safeParse(1).success, true);
  for (const quantity of [0, -1, 1.5]) assert.equal(fields.quantity.schema.safeParse(quantity).success, false);
});

test("the customer must explain, in at most 1000 characters", () => {
  assert.equal(fields.description.schema.safeParse("دوخت باز شده است").success, true);
  assert.equal(fields.description.schema.safeParse("a".repeat(orderReturnBounds.description.maxLength)).success, true);
  for (const text of ["", "   ", "a".repeat(1_001)]) assert.equal(fields.description.schema.safeParse(text).success, false);
});

test("a new request has no decision and no end", () => {
  for (const name of ["staffReply", "decidedAt", "decidedBy", "outcome", "closedAt", "closedBy", "refund"] as const) {
    assert.equal(fields[name].schema.safeParse(null).success, true, name);
  }
});

test("a request and its photos cannot lose the record they belong to", () => {
  const required = (entity: Parameters<typeof payloadFields>[0]) => payloadFields(entity).all()
    .filter((candidate) => candidate.type === "relationship" && candidate.required)
    .map((candidate) => ("name" in candidate ? candidate.name : ""));

  assert.deepEqual(required(orderReturnEntity), ["order", "orderItem", "customer"]);
  assert.deepEqual(required(returnPhotoEntity), ["orderReturn"]);
});
