import assert from "node:assert/strict";
import test from "node:test";

import type { ReturnOptions } from "./_api.types";

import {
  emptyReturnDraft,
  returnDeadlineText,
  returnDraftErrors,
  returnRefusalText,
  standingErrors,
} from "./_return-draft.util";

const item = (
  id: number,
  returnableQuantity: number,
): ReturnOptions["items"][number] => ({
  id,
  refusal: returnableQuantity === 0 ? "already-requested" : null,
  returnableQuantity,
  title: `کالای ${id}`,
  variantTitle: "",
});

const options: ReturnOptions = {
  acceptedReasons: ["defect", "size"],
  conditionText: "کالا باید استفاده‌نشده باشد.",
  deadline: "2027-01-02T20:29:59.999Z",
  items: [item(1, 2), item(2, 1), item(3, 0)],
  refusal: null,
};

test("a draft chooses for the customer only where there is one choice", () => {
  assert.deepEqual(emptyReturnDraft(options), {
    description: "",
    itemId: "",
    quantity: 1,
    reason: null,
  });
  assert.deepEqual(
    emptyReturnDraft({
      ...options,
      acceptedReasons: ["defect"],
      items: [item(2, 1), item(3, 0)],
    }),
    { description: "", itemId: "2", quantity: 1, reason: "defect" },
  );
});

test("a draft needs an item, a reason and an explanation that is more than spaces", () => {
  assert.deepEqual(
    Object.keys(
      returnDraftErrors({
        description: "  ",
        itemId: "",
        quantity: 1,
        reason: null,
      }),
    ).sort(),
    ["description", "itemId", "reason"],
  );
  assert.deepEqual(
    returnDraftErrors({
      description: "دوخت باز است",
      itemId: "1",
      quantity: 1,
      reason: "defect",
    }),
    {},
  );
});

test("an explanation over the limit of the contract is caught before it is sent", () => {
  const draft = { itemId: "1", quantity: 1, reason: "defect" as const };

  assert.deepEqual(
    returnDraftErrors({ ...draft, description: "ا".repeat(1_000) }),
    {},
  );
  assert.ok(
    returnDraftErrors({ ...draft, description: "ا".repeat(1_001) }).description,
  );
});

test("an edited field drops its own error and leaves the others standing", () => {
  const errors = { description: "الف", itemId: "ب", reason: "ج" };

  assert.equal(
    standingErrors(errors, { itemId: "1", quantity: 1 }).itemId,
    undefined,
  );
  assert.equal(
    standingErrors(errors, { itemId: "1", quantity: 1 }).reason,
    "ج",
  );
  assert.equal(
    standingErrors(errors, { description: "" }).description,
    undefined,
  );
  assert.deepEqual(standingErrors(errors, { quantity: 2 }), errors);
});

test("the deadline names the Tehran day it ends on", () => {
  assert.match(returnDeadlineText("2027-01-02T20:29:59.999Z"), /۱۲ دی ۱۴۰۵/);
});

test("every refusal the customer can act on has a reason; a shop without returns says nothing", () => {
  for (const refusal of [
    "not-started",
    "nothing-returnable",
    "window-ended",
  ] as const) {
    assert.ok(returnRefusalText({ ...options, refusal }));
  }
  assert.equal(returnRefusalText({ ...options, refusal: "disabled" }), null);
  assert.equal(returnRefusalText(options), null);
});

test("an order with only excluded goods names the shop's conditions, not goods asked for before", () => {
  const refusalFor = (
    refusals: (typeof options)["items"][number]["refusal"][],
  ) =>
    returnRefusalText({
      ...options,
      items: refusals.map((refusal, index) => ({ ...item(index, 0), refusal })),
      refusal: "nothing-returnable",
    });
  const allExcluded = refusalFor(["excluded-category", "excluded-category"]);

  assert.match(allExcluded ?? "", /طبق شرایط فروشگاه/);
  assert.notEqual(
    refusalFor(["excluded-category", "already-requested"]),
    allExcluded,
  );
});
