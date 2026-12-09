import pg from "pg";

import { configureServiceLogger, createServiceLogger } from "@repo/observability";

configureServiceLogger("cms-cli");
const logger = createServiceLogger("cms-cli", "reset-db");

// The target is never guessed and the drop is never implicit: Bun loads `.env` on its own, so
// DATABASE_URL alone does not show intent. `--yes` does.
if (!process.argv.includes("--yes")) {
  logger.fatal(
    { event: "cms.reset.confirmation.missing" },
    "Reset drops every table; run it again with --yes"
  );
  process.exit(1);
}
if (!process.env.DATABASE_URL?.trim()) {
  logger.fatal(
    { event: "cms.reset.config.missing", setting: "DATABASE_URL" },
    "DATABASE_URL is required"
  );
  process.exit(1);
}
if (process.env.NODE_ENV === "production" && process.env.CMS_RESET_ALLOW_PRODUCTION !== "true") {
  logger.fatal(
    { event: "cms.reset.production.refused", setting: "CMS_RESET_ALLOW_PRODUCTION" },
    "Reset refused in production without CMS_RESET_ALLOW_PRODUCTION=true"
  );
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL.trim();

const parsedUrl = URL.canParse(connectionString) ? new URL(connectionString) : undefined;
const dbFields = parsedUrl
  ? {
      database: parsedUrl.pathname.replace(/^\//, ""),
      host: parsedUrl.hostname,
      ...(parsedUrl.port ? { port: parsedUrl.port } : {}),
    }
  : {};

const client = new pg.Client({ connectionString });
const startedAt = Date.now();

async function run() {
  logger.info(
    { ...dbFields, event: "cms.reset.db.connection-started" },
    "Connecting to PostgreSQL"
  );
  await client.connect();
  logger.info({ event: "cms.reset.schema.drop-started" }, "Dropping public schema");
  await client.query("DROP SCHEMA IF EXISTS public CASCADE;");
  logger.info({ event: "cms.reset.schema.recreate-started" }, "Recreating public schema");
  await client.query("CREATE SCHEMA public;");
  await client.query("GRANT ALL ON SCHEMA public TO postgres;");
  await client.query("GRANT ALL ON SCHEMA public TO public;");
  logger.info(
    {
      durationMs: Math.max(0, Date.now() - startedAt),
      event: "cms.reset.schema.completed",
      outcome: "success",
    },
    "Database public schema reset successfully"
  );
  await client.end();
}

run().catch((err) => {
  logger.fatal(
    {
      durationMs: Math.max(0, Date.now() - startedAt),
      err,
      event: "cms.reset.db.failed",
      outcome: "failure",
    },
    "Failed to reset database"
  );
  process.exit(1);
});
