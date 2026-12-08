import { ORPCError } from "@orpc/client";

/** The numeric id of an account order or custom-order `[id]` segment, or `null` when it is not a positive safe integer. */
export function parseOrderId(raw: string): number | null {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const id = Number(raw);

  return Number.isSafeInteger(id) ? id : null;
}

export function isNotFoundError(error: unknown): boolean {
  return error instanceof ORPCError && error.code === "NOT_FOUND";
}
