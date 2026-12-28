import assert from "node:assert/strict";
import test from "node:test";

import { optionsOf, wordsAsOptions } from "../../shared/lib/select-options.util";
import { stockAlertEntity, stockAlertStatuses, stockAlertStatusLabels } from "./stock-alert.entity";

test("the alert select shows the Persian word of every status", () => {
  assert.deepEqual(optionsOf(stockAlertEntity, "status"), wordsAsOptions(stockAlertStatuses, stockAlertStatusLabels));
  for (const label of Object.values(stockAlertStatusLabels)) assert.match(label, /[\u0600-\u06ff]/u);
});

test("a waiting alert has no message time and no next attempt", () => {
  const { fields, } = stockAlertEntity;

  assert.equal(fields.notifiedAt.schema.safeParse(null).success, true);
  assert.equal(fields.nextAttemptAt.schema.safeParse(null).success, true);
  assert.equal(fields.requestedAt.schema.safeParse(null).success, false);
});
