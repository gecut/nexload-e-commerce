import assert from "node:assert/strict";
import test from "node:test";

import { postgresTransaction } from "./postgres-transaction";

import type { PayloadRequest } from "payload";

function requestWithSession(session: unknown): PayloadRequest {
  return {
    payload: { db: { sessions: { transaction: session, }, }, },
    transactionID: "transaction",
  } as unknown as PayloadRequest;
}

test("postgres transaction executes against the active Payload session", async () => {
  const queries: unknown[] = [];
  const req = requestWithSession({
    db: {
      async execute(query: unknown) {
        queries.push(query);
        return { rows: [{ id: 1, }], };
      },
    },
  });

  const result = await postgresTransaction(req).execute<{ id: number }>({ text: "query", });
  assert.deepEqual(result.rows, [{ id: 1, }]);
  assert.equal(queries.length, 1);
});

test("postgres transaction rejects missing and incompatible sessions", async () => {
  assert.throws(
    () => postgresTransaction(requestWithSession(undefined)),
    /PAYLOAD_TRANSACTION_UNAVAILABLE/u,
  );
  assert.throws(
    () => postgresTransaction(requestWithSession({ db: {}, })),
    /PAYLOAD_TRANSACTION_UNAVAILABLE/u,
  );
});

test("postgres transaction rejects incompatible query results", async () => {
  const req = requestWithSession({ db: { execute: async () => null, }, });
  await assert.rejects(
    () => postgresTransaction(req).execute({}),
    /POSTGRES_QUERY_RESULT_INVALID/u,
  );
});
