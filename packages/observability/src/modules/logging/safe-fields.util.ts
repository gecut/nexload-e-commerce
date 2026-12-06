import { maxNestedDepth, safeKeySet, sensitiveKeyPattern } from "./_safe-fields.constants";

type SafeLogPrimitive = boolean | number | string | null;
type SafeLogValue = SafeLogPrimitive | SafeLogValue[] | { [key: string]: SafeLogValue };

function sanitizeValue (
  value: unknown, depth: number
): SafeLogValue | undefined {
  if (depth > maxNestedDepth) return "[TRUNCATED]";
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value === "string") return value.slice(
    0, 512
  );
  if (Array.isArray(value)) {
    return value.slice(
      0, 20
    ).map((item) => sanitizeValue(
      item, depth + 1
    ) ?? "[OMITTED]");
  }
  if (typeof value !== "object") return undefined;
  const output: { [key: string]: SafeLogValue } = {};

  for (const [
    key,
    nested
  ] of Object.entries(value)) {
    if (
      sensitiveKeyPattern.test(key)
      || key === "error"
      || !safeKeySet.has(key)
    ) continue;
    const sanitized = sanitizeValue(
      nested, depth + 1
    );

    if (sanitized !== undefined) output[key] = sanitized;
  }

  return output;
}

export function safeLogFields (fields: Record<string, unknown>): Record<string, SafeLogValue> {
  const sanitized = sanitizeValue(
    fields, 0
  );

  return sanitized && typeof sanitized === "object" && !Array.isArray(sanitized)
    ? sanitized
    : {};
}
