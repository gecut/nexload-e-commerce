import type { SQL } from "@payloadcms/db-postgres/drizzle";

/** One thing that must hold in the whole shop. The query selects the `id` of every row that breaks it. */
export type ShopRule = { broken: SQL; rule: string };
