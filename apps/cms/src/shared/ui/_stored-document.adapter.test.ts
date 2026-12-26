import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import { readStoredDocument } from "./_stored-document.adapter";

const { fetch: realFetch } = globalThis;
let answer: Response;
let asked: string[] = [];

beforeEach(() => {
  asked = [];
  Object.assign(globalThis, {
    fetch: async (url: string) => {
      asked.push(url);

      return answer;
    },
  });
});

afterEach(() => {
  Object.assign(globalThis, { fetch: realFetch });
});

void test("the stored entry is read with ids for its relationships", async () => {
  answer = Response.json({ id: 7, status: "approved" });
  assert.deepEqual(await readStoredDocument("reviews", 7), { id: 7, status: "approved" });
  assert.deepEqual(asked, ["/api/reviews/7?depth=0"]);
});

void test("an entry that cannot be read is never taken for the stored one", async () => {
  answer = Response.json({ errors: [{ message: "no" }] }, { status: 403 });
  await assert.rejects(readStoredDocument("reviews", 7), /reviews 7 not read: 403/u);
});
