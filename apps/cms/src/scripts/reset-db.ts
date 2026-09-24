import pg from "pg";

const connectionString =
  process.env.DATABASE_URL ||
  "postgres://postgres:postgres@localhost:5432/nexload_commerce_20";

const client = new pg.Client({ connectionString });

async function run() {
  console.log("Connecting to PostgreSQL at", connectionString.replace(/:[^:@]*@/, ":***@"));
  await client.connect();
  console.log("Dropping public schema...");
  await client.query("DROP SCHEMA IF EXISTS public CASCADE;");
  console.log("Recreating public schema...");
  await client.query("CREATE SCHEMA public;");
  await client.query("GRANT ALL ON SCHEMA public TO postgres;");
  await client.query("GRANT ALL ON SCHEMA public TO public;");
  console.log("Database public schema reset successfully.");
  await client.end();
}

run().catch((err) => {
  console.error("Failed to reset database:", err);
  process.exit(1);
});
