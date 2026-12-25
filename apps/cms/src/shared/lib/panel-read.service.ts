import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres/drizzle";

import { postgresTransaction } from "./postgres-transaction.service";

/** No page of the panel waits longer than this for one of its reads. */
const PANEL_LIMIT_MS = 5000;

/** The database gives up a little earlier, so that its own error arrives first and the connection is free again. */
const STATEMENT_LIMIT_MS = 4500;

/**
 * Fails when `run` has not settled after 5 seconds, and tells `run` so. It frees only the page: a read of the
 * database goes through `panelRead`, or its query would keep a connection of the pool that the shop uses, too.
 */
export async function withinPanelLimit<Data>(run: (signal: AbortSignal) => Promise<Data>): Promise<Data> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeUp = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const error = new DOMException("PANEL_READ_TIMED_OUT", "TimeoutError");

      controller.abort(error);
      reject(error);
    }, PANEL_LIMIT_MS);
  });

  try {
    return await Promise.race([run(controller.signal), timeUp]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * One read of the database for a page of the panel that ends in the database itself: a locked table or a slow query
 * must neither hold the page nor a connection. `read` gets a request of its own, in a short read-only transaction.
 *
 * - `read` passes this request on and starts one query after the other. After a failure the request is worth nothing:
 *   Payload would go on without the transaction, and so without the limit.
 * - Never call it inside another `panelRead`: each one takes a connection.
 */
export function panelRead<Data>(
  { payload, user }: { payload: PayloadRequest["payload"]; user?: PayloadRequest["user"] },
  read: (req: PayloadRequest) => Promise<Data>,
): Promise<Data> {
  return withinPanelLimit(async (signal) => {
    const transactionID = await payload.db.beginTransaction({ accessMode: "read only" });

    if (transactionID === null) throw new Error("PAYLOAD_TRANSACTION_UNAVAILABLE");

    try {
      // A full pool may give the connection only now, when nobody waits for the answer any more.
      signal.throwIfAborted();

      const req = { payload, transactionID, user } as PayloadRequest;

      await postgresTransaction(req).execute(sql`
        SELECT set_config('statement_timeout', ${String(STATEMENT_LIMIT_MS)}, true)
      `);

      return await read(req);
    } finally {
      await payload.db.rollbackTransaction(transactionID);
    }
  });
}
