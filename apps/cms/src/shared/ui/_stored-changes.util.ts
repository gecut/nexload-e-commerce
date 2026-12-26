import type { FormState } from "payload";

type StoredChange = { path: string; value: boolean | null | number | string };

const isSingleValue = (value: unknown): value is StoredChange["value"] => (
  value === null || ["boolean", "number", "string"].includes(typeof value)
);

/** An empty box and a value that was never set mean the same. */
const isSame = (one: unknown, other: unknown) => (one === "" ? null : one ?? null) === (other === "" ? null : other ?? null);

/** The same content, in whatever order an object has its keys. */
function isAlike(one: unknown, other: unknown): boolean {
  if (typeof one !== "object" || typeof other !== "object" || one === null || other === null) return isSame(one, other);

  return Array.isArray(one) === Array.isArray(other)
    && [...new Set([...Object.keys(one), ...Object.keys(other)])]
      .every((key) => isAlike(Reflect.get(one, key), Reflect.get(other, key)));
}

const valueAt = (stored: unknown, path: string): unknown => path.split(".").reduce<unknown>(
  (value, key) => (typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined),
  stored,
);

/** `items.0.quantity` */
const isInRow = (path: string) => /\.\d+\./u.test(path);

/**
 * The single values that are stored otherwise than the form shows them, for example after a deed. A field that the
 * person has changed is not among them. No deed writes a list or an object of an entry, so those are left out, too.
 */
export function storedChanges(fields: FormState, stored: object): StoredChange[] {
  return Object.entries(fields).flatMap(([path, { initialValue, rows, value }]) => {
    const next = valueAt(stored, path);
    const isTyped = !isSame(value, initialValue);

    return rows || isInRow(path) || isTyped || !isSingleValue(next) || isSame(value, next) ? [] : [{ path, value: next }];
  });
}

function isStoredOtherwise({ initialValue, rows }: FormState[string], next: unknown): boolean {
  // The server did not send it.
  if (next === undefined) return false;
  if (rows) return (Array.isArray(next) ? next.length : 0) !== (initialValue ?? 0);
  // The fields of a group count one by one. A join shows other entries, and a deed may add one; no save sends it.
  if (typeof next === "object" && next !== null && (initialValue === undefined || "docs" in next)) return false;

  return !isAlike(initialValue, next);
}

/**
 * Whether the entry holds a change that `storedChanges` leaves out, so that the next save of the form would write the
 * older value over it.
 */
export function hidesStoredChange(fields: FormState, stored: object): boolean {
  const taken = new Set(storedChanges(fields, stored).map(({ path }) => path));

  return Object.entries(fields).some(([path, field]) => !taken.has(path) && isStoredOtherwise(field, valueAt(stored, path)));
}
