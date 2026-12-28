function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isHeld(stored: unknown, wanted: unknown): boolean {
  if (wanted == null) return stored == null;
  if (Array.isArray(wanted)) {
    return Array.isArray(stored)
      && stored.length === wanted.length
      && wanted.every((item, index) => isHeld(stored[index], item));
  }
  if (isRecord(wanted)) return isRecord(stored) && holdsData(stored, wanted);

  // A relation may come back as its document.
  return Object.is(isRecord(stored) ? stored.id : stored, wanted);
}

/**
 * Whether a stored document already has every value of the seed data; what it has besides (ids, times, other fields)
 * does not count. A seed run skips such a row: a save would still write a version, a search sync and a new `updatedAt`.
 */
export function holdsData(stored: object, wanted: object): boolean {
  const values = stored as Record<string, unknown>;

  return Object.entries(wanted).every(([key, value]) => isHeld(values[key], value));
}
