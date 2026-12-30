import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import type { OrderReturn } from "./_api.types";

import {
  type ReturnSubmission,
  submitReturn,
} from "./_return-submit.feature.client";

const sent: OrderReturn = {
  closedAt: null,
  createdAt: "2026-12-27T08:00:00.000Z",
  decidedAt: null,
  description: "دوخت باز است",
  id: 9,
  item: { id: 4, title: "کلاه", variantTitle: "آبی" },
  outcome: null,
  photoIds: [],
  quantity: 1,
  reason: "defect",
  staffReply: null,
  status: "pending",
};

const submission: ReturnSubmission = {
  knownReturnIds: [2],
  orderId: 7,
  photos: [],
  request: {
    description: " دوخت باز است ",
    orderItemId: 4,
    quantity: 1,
    reason: "defect",
  },
  unanswered: null,
};

const lostAttempt = {
  knownReturnIds: submission.knownReturnIds,
  request: submission.request,
};

/** The API of one attempt: what a create answers, and which requests the order lists afterwards. */
function api({
  create,
  listed,
}: {
  create: () => Promise<OrderReturn>;
  listed: () => Promise<OrderReturn[]>;
}) {
  const calls: string[] = [];

  return {
    calls,
    deps: {
      create: () => {
        calls.push("create");

        return create();
      },
      listReturns: () => {
        calls.push("list");

        return listed();
      },
    },
  };
}

const lost = async () => {
  throw new TypeError("Failed to fetch");
};

test("an accepted request is sent once", async () => {
  const { calls, deps } = api({
    create: async () => sent,
    listed: async () => [],
  });

  assert.deepEqual(await submitReturn(deps, submission), { kind: "sent" });
  assert.deepEqual(calls, ["create"]);
});

test("a refusal of the shop comes back with its own message", async () => {
  const { calls, deps } = api({
    create: async () => {
      throw new ORPCError("CONFLICT", {
        defined: true,
        message: "دیگر ممکن نیست.",
        status: 409,
      });
    },
    listed: async () => [],
  });

  assert.deepEqual(await submitReturn(deps, submission), {
    isOutdated: true,
    kind: "refused",
    message: "دیگر ممکن نیست.",
  });
  assert.deepEqual(calls, ["create"]);
});

test("a request whose answer got lost counts as sent when the order lists it", async () => {
  const { deps } = api({ create: lost, listed: async () => [sent] });

  assert.deepEqual(await submitReturn(deps, submission), { kind: "sent" });
});

test("a server error after which the order does not list the request leaves the result open", async () => {
  const { deps } = api({
    create: async () => {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        defined: true,
        message: "خطا",
        status: 500,
      });
    },
    listed: async () => [],
  });

  assert.equal((await submitReturn(deps, submission)).kind, "unknown");
});

test("an earlier request for the same item is not taken for the lost one", async () => {
  const { deps } = api({
    create: lost,
    listed: async () => [{ ...sent, id: 2 }],
  });

  assert.equal((await submitReturn(deps, submission)).kind, "unknown");
});

test("another press after a lost answer looks at the order before it sends anything", async () => {
  const arrived = api({ create: async () => sent, listed: async () => [sent] });

  assert.deepEqual(
    await submitReturn(arrived.deps, {
      ...submission,
      unanswered: lostAttempt,
    }),
    { kind: "sent" },
  );
  assert.deepEqual(arrived.calls, ["list"]);

  const missing = api({ create: async () => sent, listed: async () => [] });

  assert.deepEqual(
    await submitReturn(missing.deps, {
      ...submission,
      unanswered: lostAttempt,
    }),
    { kind: "sent" },
  );
  assert.deepEqual(missing.calls, ["list", "create"]);
});

test("a text that changed after the lost answer does not hide the request that arrived", async () => {
  const { calls, deps } = api({
    create: async () => sent,
    listed: async () => [sent],
  });
  const edited = {
    ...submission,
    request: { ...submission.request, description: "متن تازه" },
    unanswered: lostAttempt,
  };

  assert.deepEqual(await submitReturn(deps, edited), { kind: "sent" });
  assert.deepEqual(calls, ["list"]);
});

test("nothing is sent again while the order cannot be read", async () => {
  const { calls, deps } = api({ create: async () => sent, listed: lost });

  assert.equal(
    (
      await submitReturn(deps, {
        ...submission,
        unanswered: lostAttempt,
      })
    ).kind,
    "unknown",
  );
  assert.deepEqual(calls, ["list"]);
});

test("a text the shop stored in another form is still the same request", async () => {
  const { calls, deps } = api({
    create: async () => sent,
    listed: async () => [{ ...sent, description: "دوخت  باز است" }],
  });

  assert.deepEqual(
    await submitReturn(deps, { ...submission, unanswered: lostAttempt }),
    { kind: "sent" },
  );
  assert.deepEqual(calls, ["list"]);
});

test("a request the page already lists after the lost answer is still recognised", async () => {
  const { calls, deps } = api({
    create: async () => sent,
    listed: async () => [sent],
  });

  await submitReturn(deps, {
    ...submission,
    knownReturnIds: [2, 9],
    unanswered: lostAttempt,
  });
  assert.deepEqual(calls, ["list"]);
});

test("a request for another item goes out although the lost one arrived", async () => {
  const { calls, deps } = api({
    create: async () => sent,
    listed: async () => [sent],
  });

  assert.deepEqual(
    await submitReturn(deps, {
      ...submission,
      request: { ...submission.request, orderItemId: 5 },
      unanswered: lostAttempt,
    }),
    { kind: "sent" },
  );
  assert.deepEqual(calls, ["list", "create"]);
});
