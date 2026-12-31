import * as z from "zod";

/** Payload's `createdAt` timestamp: restated because it is not an entity field. */
export const isoTimestampSchema = z.iso.datetime();
