import { ValidationError } from "payload";

/** The unique index a caller expects to collide: its collection and a fragment of the reported field path. */
export type UniqueViolationTarget = {
  collection: string;
  path: string;
};

/**
 * True when a write failed on a unique index. Payload converts a PostgreSQL
 * `23505` on its own writes into a `ValidationError` without `cause`, so both
 * shapes are recognised: that error for `target`, or `23505` in the cause chain.
 */
export function isUniqueViolation(error: unknown, target: UniqueViolationTarget): boolean {
  if (
    error instanceof ValidationError
    && error.data.collection === target.collection
    && error.data.errors.some(({ path, }) => path.includes(target.path))
  ) return true;
  const visited = new Set<unknown>();
  let current: unknown = error;

  while (current && typeof current === "object" && !visited.has(current)) {
    visited.add(current);
    if ("code" in current && current.code === "23505") return true;
    current = "cause" in current ? current.cause : undefined;
  }

  return false;
}
