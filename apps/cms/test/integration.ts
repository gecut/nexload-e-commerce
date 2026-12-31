import type { Payload, SanitizedConfig } from "payload";

type HarnessModules = {
  config: Promise<SanitizedConfig> | SanitizedConfig;
  configuredDatabaseUrl: string;
  getPayload: (options: { config: Promise<SanitizedConfig> | SanitizedConfig }) => Promise<Payload>;
};

let payloadPromise: Promise<Payload> | null = null;

async function loadHarnessModules(): Promise<HarnessModules> {
  const [{ default: config }, { getPayload }, { cmsEnv }] = await Promise.all([
    import("../src/payload.config"),
    import("payload"),
    import("@/shared/lib"),
  ]);

  return { config, configuredDatabaseUrl: cmsEnv.databaseUrl, getPayload };
}

/**
 * Refuses to run unless the loaded config points at the test database.
 * A module that read the env before `DATABASE_URL` was set would otherwise
 * keep the `.env` database. The URLs are never part of the error.
 */
export function assertTestDatabase(configuredDatabaseUrl: string, testDatabaseUrl: string): void {
  if (configuredDatabaseUrl !== testDatabaseUrl) {
    throw new Error(
      "Integration harness refused to start: the loaded Payload config does not use TEST_DATABASE_URL. "
      + "A module read the env before the harness set DATABASE_URL; load env-reading modules lazily.",
    );
  }
}

/** Stands in for the storefront. Without an answer the messages of one test file would be tried again during the next ones. */
function answerRevalidation(): void {
  const { fetch } = globalThis;

  globalThis.fetch = Object.assign((...args: Parameters<typeof fetch>) => (
    args[0] instanceof Request || !String(args[0]).endsWith("/api/revalidate")
      ? fetch(...args)
      : Promise.resolve(new Response(null, { status: 200 }))
  ), fetch);
}

export async function startIntegrationPayload(
  databaseUrl: string,
  load: () => Promise<HarnessModules> = loadHarnessModules,
): Promise<Payload> {
  process.env.DATABASE_URL = databaseUrl;
  const { config, configuredDatabaseUrl, getPayload } = await load();

  assertTestDatabase(configuredDatabaseUrl, databaseUrl);
  const payload = await getPayload({ config });

  // A request handler of Payload starts the cron of the config on this shared instance, and its jobs would then take
  // rows and write log lines in the middle of a test. Tests run their jobs themselves.
  payload._initializeCrons = () => Promise.resolve();
  await payload.db.migrate();
  answerRevalidation();

  return payload;
}

/**
 * Opt-in database harness for `*.integration.test.ts` files.
 * Returns `null` when `TEST_DATABASE_URL` is unset so the caller can skip.
 */
export async function integrationPayload(): Promise<Payload | null> {
  const databaseUrl = process.env.TEST_DATABASE_URL;

  if (!databaseUrl) return null;
  payloadPromise ??= startIntegrationPayload(databaseUrl);

  return payloadPromise;
}
