import type { FormState } from "payload";

type StoredChange = { path: string; value: boolean | null | number | string };

const isSingleValue = (value: unknown): value is StoredChange["value"] => (
  value === null || ["boolean", "number", "string"].includes(typeof value)
);

/** An empty box and a value that was never set mean the same. */
const isSame = (one: unknown, other: unknown) => (one === "" ? null : one ?? null) === (other === "" ? null : other ?? null);

const valueAt = (stored: unknown, path: string): unknown => path.split(".").reduce<unknown>(
  (value, key) => (typeof value === "object" && value !== null && !Array.isArray(value) ? Reflect.get(value, key) : undefined),
  stored,
);

/**
 * The single values that are stored otherwise than the form shows them, for example after a deed. A field that the
 * person has changed is not among them. No deed writes a list or an object of an entry, so those are left out, too.
 */
export function storedChanges(fields: FormState, stored: object): StoredChange[] {
  return Object.entries(fields).flatMap(([path, { initialValue, rows, value }]) => {
    const next = valueAt(stored, path);
    const isTyped = !isSame(value, initialValue);

    return rows || isTyped || !isSingleValue(next) || isSame(value, next) ? [] : [{ path, value: next }];
  });
}
