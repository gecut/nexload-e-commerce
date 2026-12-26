import assert from "node:assert/strict";
import test from "node:test";

import { serializeLogError } from "./error-serialization.util";

const QUERY = "select \"id\" from \"customers\" where \"full_name\" ilike $1 limit $2";

/** The shape of a failed query: the typed text of a person stands in the message, and so in the stack. */
function failedQuery (parameters: string) {
  const cause = Object.assign(new Error("canceling statement due to statement timeout"), { code: "57014" });

  return new Error(`Failed query: ${QUERY}\nparams: ${parameters}`, { cause });
}

test("a failed query is logged without its parameters, and keeps the query, the place and the cause", () => {
  for (const parameters of ["%مریم رضایی%,10", "%مریم\nرضایی%,10", "%مریم\n    at رضایی%,10"]) {
    const { cause, message, name, stack } = serializeLogError(failedQuery(parameters));

    assert.equal(name, "Error");
    assert.equal(message, `Failed query: ${QUERY}\nparams: [REDACTED]`);
    assert.ok(stack);
    assert.ok(stack.startsWith(`Error: ${message}\n    at `));
    assert.match(stack, /error-serialization\.util\.test/u);
    assert.doesNotMatch(stack, /مریم|رضایی/u);
    assert.equal(cause?.message, "canceling statement due to statement timeout");
  }
});

test("a failed query is found as a cause, inside another message and in a changed one", () => {
  const wrapped = new Error("Search failed", { cause: failedQuery("%مریم%") });
  const inside = new Error(`Search failed: ${failedQuery("%مریم%").message}`);
  const query = failedQuery("%مریم%");
  // Node keeps the first message in the stack.
  const changed = Object.assign(new Error("Search failed"), { stack: `Error: ${query.message}\n    at search (find.ts:1:1)` });

  for (const error of [wrapped, inside, changed, { message: failedQuery("%مریم%").message, name: "QueryError" }]) {
    const line = JSON.stringify(serializeLogError(error));

    assert.doesNotMatch(line, /مریم/u);
    assert.match(line, /Failed query: select/u);
  }
});

test("the word params in any other error stays", () => {
  assert.equal(serializeLogError(new Error("Wrong params: id")).message, "Wrong params: id");
});

test("a long text that repeats the start of a failed query does not hold up the process", () => {
  const start = performance.now();

  serializeLogError(new Error("Failed query: ".repeat(20_000)));

  assert.ok(performance.now() - start < 500);
});
