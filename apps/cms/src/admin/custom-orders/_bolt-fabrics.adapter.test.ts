import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";

import { readFabrics } from "./_bolt-fabrics.adapter";

const fabrics = [{ boltLengthCm: 4000, id: 1, title: "کتان" }];
const answer = (response: () => Promise<Response>) => mock.method(globalThis, "fetch", response);

afterEach(() => {
  mock.restoreAll();
});

test("the chosen fabrics are asked for by their ids", async () => {
  const fetched = answer(() => Promise.resolve(Response.json({ docs: fabrics })));

  assert.deepEqual(await readFabrics(["1", "7"]), { fabrics, kind: "read" });

  const url = new URL(String((fetched.mock.calls[0]?.arguments as unknown[])[0]), "http://panel.test");

  assert.equal(url.pathname, "/api/fabrics");
  assert.deepEqual(
    [url.searchParams.get("where[id][in][0]"), url.searchParams.get("where[id][in][1]")],
    ["1", "7"],
  );
});

for (const [name, response] of [
  ["a refusal", () => Promise.resolve(Response.json({ docs: [], errors: [{ message: "no" }] }, { status: 403 }))],
  ["an answer that is no JSON", () => Promise.resolve(new Response("<html></html>"))],
  ["an answer without a list", () => Promise.resolve(Response.json({ message: "x" }))],
  ["a broken connection", () => Promise.reject(new TypeError("Failed to fetch"))],
] as const) {
  test(`${name} is a failed reading and not an empty list`, async () => {
    answer(response);

    assert.deepEqual(await readFabrics(["1"]), { kind: "failed" });
  });
}
