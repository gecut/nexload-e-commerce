import assert from "node:assert/strict";
import test from "node:test";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { refundCauseLabels, refundStatusLabels } from "./refund-labels.constants";
import { paymentRefundEntity, refundCauses, refundStatuses } from "./refund.entity";

const PERSIAN_LETTER = /[\u0600-\u06ff]/u;

function refundOptions (name: string) {
  const found = payloadFields(paymentRefundEntity).all()
    .find((candidate) => "name" in candidate && candidate.name === name);

  return found?.type === "select" ? found.options : undefined;
}

const wordsAsOptions = (values: readonly string[], labels: Record<string, string>) => values.map((value) => ({ label: labels[value], value, }));

test("every refund status has a Persian word", () => {
  assert.deepEqual(new Set(Object.keys(refundStatusLabels)), new Set(refundStatuses));
  for (const label of Object.values(refundStatusLabels)) assert.match(label, PERSIAN_LETTER);
  assert.equal(refundStatusLabels.pending, "در انتظار واریز");
});

test("every refund cause has a Persian word", () => {
  assert.deepEqual(new Set(Object.keys(refundCauseLabels)), new Set(refundCauses));
  for (const label of Object.values(refundCauseLabels)) assert.match(label, PERSIAN_LETTER);
});

test("the refund selects show the words of the maps", () => {
  assert.deepEqual(refundOptions("status"), wordsAsOptions(refundStatuses, refundStatusLabels));
  assert.deepEqual(refundOptions("cause"), wordsAsOptions(refundCauses, refundCauseLabels));
});
