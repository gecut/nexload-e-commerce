import type { Payload } from "payload";

let payloadPromise: Promise<Payload> | null = null;

async function startPayload(databaseUrl: string): Promise<Payload> {
  process.env.DATABASE_URL = databaseUrl;
  const [{ default: config }, { getPayload }] = await Promise.all([
    import("../src/payload.config"),
    import("payload"),
  ]);
  const payload = await getPayload({ config });

  await payload.db.migrate();

  return payload;
}

/**
 * Opt-in database harness for `*.integration.test.ts` files.
 * Returns `null` when `TEST_DATABASE_URL` is unset so the caller can skip.
 */
export async function integrationPayload(): Promise<Payload | null> {
  const databaseUrl = process.env.TEST_DATABASE_URL;

  if (!databaseUrl) return null;
  payloadPromise ??= startPayload(databaseUrl);

  return payloadPromise;
}
