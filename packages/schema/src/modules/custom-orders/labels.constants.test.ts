import assert from "node:assert/strict";
import test from "node:test";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { customOrderEntity, customOrderStatuses } from "./custom-order.entity";
import { customOrderEventEntity, customOrderEventTypes } from "./event.entity";
import { customOrderEventLabels, customOrderStatusLabels } from "./labels.constants";

const PERSIAN_LETTER = /[\u0600-\u06ff]/u;

function optionsOf(entity: Parameters<typeof payloadFields>[0], name: string) {
  const found = payloadFields(entity).all()
    .find((candidate) => "name" in candidate && candidate.name === name);

  return found?.type === "select" ? found.options : undefined;
}

const wordsAsOptions = (values: readonly string[], labels: Record<string, string>) => values.map((value) => ({ label: labels[value], value }));

test("every custom order status has a Persian word", () => {
  assert.deepEqual(new Set(Object.keys(customOrderStatusLabels)), new Set(customOrderStatuses));
  for (const label of Object.values(customOrderStatusLabels)) assert.match(label, PERSIAN_LETTER);
  assert.equal(customOrderStatusLabels["awaiting-balance"], "در انتظار پرداخت باقی‌مانده");
});

test("every custom order event has a Persian word", () => {
  assert.deepEqual(new Set(Object.keys(customOrderEventLabels)), new Set(customOrderEventTypes));
  for (const label of Object.values(customOrderEventLabels)) assert.match(label, PERSIAN_LETTER);
});

test("the custom order selects show the words of the maps", () => {
  const statusOptions = wordsAsOptions(customOrderStatuses, customOrderStatusLabels);

  assert.deepEqual(optionsOf(customOrderEntity, "status"), statusOptions);
  assert.deepEqual(optionsOf(customOrderEventEntity, "fromStatus"), statusOptions);
  assert.deepEqual(optionsOf(customOrderEventEntity, "toStatus"), statusOptions);
  assert.deepEqual(optionsOf(customOrderEventEntity, "type"), wordsAsOptions(customOrderEventTypes, customOrderEventLabels));
});
