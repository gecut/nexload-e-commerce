import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import { approveReturn, closeReturn, readReturn, readReturnPhoto, rejectReturn } from "./_operations.adapter";

const { fetch: realFetch } = globalThis;
let answer: unknown = null;
let sent: { body: unknown; path: string }[] = [];

/** The real client in front of a network that writes down each request. Without an answer the network is gone. */
beforeEach(() => {
  answer = null;
  sent = [];
  Object.assign(globalThis, {
    fetch: async (url: string | URL, init?: RequestInit) => {
      sent.push({ body: JSON.parse(String(init?.body)), path: new URL(url).pathname });
      if (answer === null) throw new Error("offline");

      return Response.json(answer);
    },
    window: { location: { origin: "https://panel.test" } },
  });
});

afterEach(() => {
  Object.assign(globalThis, { fetch: realFetch });
  Reflect.deleteProperty(globalThis, "window");
});

const decision = { returnId: 7, staffReply: "کالا را بفرستید" };
const end = {
  outcome: "کالا رسید",
  refund: { amount: 200_000, reference: "8842", transferredAt: "2026-12-25T08:30:00.000Z" },
  returnId: 7,
};

const cases = [
  { body: { returnId: 7 }, call: () => readReturn({ returnId: 7 }), path: "getStaffView" },
  { body: decision, call: () => approveReturn(decision), path: "approve" },
  { body: decision, call: () => rejectReturn(decision), path: "reject" },
  { body: end, call: () => closeReturn(end), path: "close" },
  { body: { photoId: 3 }, call: () => readReturnPhoto({ photoId: 3 }), path: "downloadStaffPhoto" },
];

for (const { body, call, path } of cases) {
  void test(`${path} sends what the panel gave, once`, async () => {
    await assert.rejects(call());
    assert.deepEqual(sent, [{ body, path: `/api/commerce/returns/${path}` }]);
  });
}

void test("a photo becomes an address with its own bytes and type", async () => {
  answer = { contentBase64: "bG9nbw==", mimeType: "image/webp" };
  const url = await readReturnPhoto({ photoId: 3 });

  try {
    const photo = await (await realFetch(url)).blob();

    assert.equal(photo.type, "image/webp");
    assert.equal(await photo.text(), "logo");
  } finally {
    URL.revokeObjectURL(url);
  }
});
