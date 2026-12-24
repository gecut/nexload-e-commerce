import assert from "node:assert/strict";
import test from "node:test";

import { optionsOf, wordsAsOptions } from "../../shared/lib/select-options.util";
import { orderEventEntity, orderEventTypes } from "./event.entity";
import { orderEventLabels, orderStatusLabels } from "./labels.constants";
import { orderEntity, orderStatuses } from "./order.entity";

const PERSIAN_LETTER = /[\u0600-\u06ff]/u;

test("every order status has a Persian word", () => {
  assert.deepEqual(new Set(Object.keys(orderStatusLabels)), new Set(orderStatuses));
  for (const label of Object.values(orderStatusLabels)) assert.match(label, PERSIAN_LETTER);
  assert.equal(orderStatusLabels.processing, "در حال آماده‌سازی");
});

test("every order event has a Persian word", () => {
  assert.deepEqual(new Set(Object.keys(orderEventLabels)), new Set(orderEventTypes));
  for (const label of Object.values(orderEventLabels)) assert.match(label, PERSIAN_LETTER);
});

test("the order selects show the words of the maps", () => {
  assert.deepEqual(optionsOf(orderEntity, "status"), wordsAsOptions(orderStatuses, orderStatusLabels));
  assert.deepEqual(optionsOf(orderEventEntity, "type"), wordsAsOptions(orderEventTypes, orderEventLabels));
});
