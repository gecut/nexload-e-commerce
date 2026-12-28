import assert from "node:assert/strict";
import test from "node:test";

import { returnOptionsSchema } from "@repo/contracts/cms";
import { commercePolicyDefaults } from "@repo/schema/settings/commerce-policy";

import {
  acceptsReturnRequest,
  returnEligibility,
  type ReturnLine,
  type ReturnOrder,
  type ReturnPolicy,
} from "./_eligibility.service";

const { excludedCategories: _excluded, ...defaults } = commercePolicyDefaults.returns;
const policy: ReturnPolicy = {
  ...defaults,
  acceptedReasons: [...defaults.acceptedReasons],
  excludedCategoryIds: [],
  windowDays: 7,
};

// 14:30 on 10 December in Tehran, so the seventh day after it ends at 20:29:59.999Z on the 17th.
const delivered: ReturnOrder = {
  deliveredAt: "2026-12-10T11:00:00.000Z",
  shippedAt: "2026-12-08T11:00:00.000Z",
  status: "delivered",
};
const soon = new Date("2026-12-11T08:00:00.000Z");
const line: ReturnLine = { id: 1, isExcluded: false, orderedQuantity: 3, requestedQuantity: 0, };

const check = (input: { lines?: ReturnLine[]; now?: Date; order?: Partial<ReturnOrder>; policy?: Partial<ReturnPolicy> } = {}) => (
  returnEligibility({
    lines: input.lines ?? [line],
    now: input.now ?? soon,
    order: { ...delivered, ...input.order, },
    policy: { ...policy, ...input.policy, },
  })
);

test("a delivered order inside its window offers every ordered unit", () => {
  assert.deepEqual(check(), {
    deadline: new Date("2026-12-17T20:29:59.999Z"),
    lines: [{ id: 1, refusal: null, returnableQuantity: 3, }],
    refusal: null,
  });
});

test("the window ends with the last day in Tehran, not at the hour of the delivery", () => {
  assert.equal(check({ now: new Date("2026-12-17T20:29:59.999Z"), }).refusal, null);
  assert.equal(check({ now: new Date("2026-12-17T20:30:00.000Z"), }).refusal, "window-ended");
});

test("a delivery just after midnight in Tehran counts from the new day", () => {
  assert.deepEqual(
    check({ order: { deliveredAt: "2026-12-10T20:30:00.000Z", }, }).deadline,
    new Date("2026-12-18T20:29:59.999Z"),
  );
});

test("a window that starts at the delivery waits for it", () => {
  const shipped = check({ order: { deliveredAt: null, status: "shipped", }, });

  assert.equal(shipped.refusal, "not-started");
  assert.equal(shipped.deadline, null);
});

test("a window that starts at the shipping counts from it, before and after the delivery", () => {
  for (const status of ["shipped", "delivered"] as const) {
    const result = check({ order: { status, }, policy: { windowStartsAt: "shipped", }, });

    assert.equal(result.refusal, null, status);
    assert.deepEqual(result.deadline, new Date("2026-12-15T20:29:59.999Z"), status);
  }
});

test("an order in any other status takes no request, whatever times it has", () => {
  for (const status of ["pending-payment", "paid", "processing", "cancelled", "expired"] as const) {
    for (const windowStartsAt of ["delivered", "shipped"] as const) {
      assert.equal(check({ order: { status, }, policy: { windowStartsAt, }, }).refusal, "not-started", status);
    }
  }
});

test("a shop that takes no returns, or accepts no reason, refuses first of all", () => {
  assert.equal(check({ policy: { enabled: false, }, }).refusal, "disabled");
  assert.equal(check({ policy: { acceptedReasons: [], }, }).refusal, "disabled");
  assert.equal(check({ order: { status: "paid", }, policy: { enabled: false, }, }).refusal, "disabled");
});

test("requests that were not rejected take their units away", () => {
  assert.deepEqual(check({ lines: [{ ...line, requestedQuantity: 2, }], }).lines, [
    { id: 1, refusal: null, returnableQuantity: 1, }
  ]);
  const covered = check({ lines: [{ ...line, requestedQuantity: 3, }], });

  assert.deepEqual(covered.lines, [{ id: 1, refusal: "already-requested", returnableQuantity: 0, }]);
  assert.equal(covered.refusal, "nothing-returnable");
});

test("an excluded product is refused, and the other lines of the order are not", () => {
  const result = check({ lines: [{ ...line, isExcluded: true, }, { ...line, id: 2, }], });

  assert.deepEqual(result.lines, [
    { id: 1, refusal: "excluded-category", returnableQuantity: 0, },
    { id: 2, refusal: null, returnableQuantity: 3, }
  ]);
  assert.equal(result.refusal, null);
  assert.equal(check({ lines: [{ ...line, isExcluded: true, }], }).refusal, "nothing-returnable");
});

test("a request is taken only for an open order, an accepted reason and units that are left", () => {
  const request = { orderItemId: 1, quantity: 3, reason: "size", } as const;
  const accepts = (input: Parameters<typeof check>[0], changed: Partial<Parameters<typeof acceptsReturnRequest>[2]> = {}) => (
    acceptsReturnRequest(check(input), { ...policy, ...input?.policy, }, { ...request, ...changed, })
  );

  assert.equal(accepts({}), true);
  assert.equal(accepts({}, { quantity: 4, }), false);
  assert.equal(accepts({}, { orderItemId: 9, }), false);
  assert.equal(accepts({ policy: { acceptedReasons: ["defect"], }, }), false);
  assert.equal(accepts({ now: new Date("2026-12-18T08:00:00.000Z"), }), false);
  assert.equal(accepts({ lines: [{ ...line, isExcluded: true, }], }), false);
});

test("every answer is one that the contract takes", () => {
  const item = { title: "کلاه", variantTitle: "مشکی", };

  for (const input of [{}, { policy: { enabled: false, }, }, { lines: [{ ...line, requestedQuantity: 3, }], }, { order: { status: "paid", } as const, }]) {
    const { deadline, lines, refusal } = check(input);

    assert.equal(returnOptionsSchema.safeParse({
      acceptedReasons: policy.acceptedReasons,
      conditionText: policy.conditionText,
      deadline: deadline?.toISOString() ?? null,
      items: lines.map((entry) => ({ ...item, ...entry, })),
      refusal,
    }).success, true, JSON.stringify(input));
  }
});
