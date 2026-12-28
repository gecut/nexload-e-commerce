import type { PayloadRequest } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";

/** Runs `work` in the open transaction of the request, or in one of its own that ends with it. */
export async function inTransaction<T>(req: PayloadRequest, work: () => Promise<T>): Promise<T> {
  const started = await initTransaction(req);

  try {
    const result = await work();

    if (started) await commitTransaction(req);

    return result;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}
