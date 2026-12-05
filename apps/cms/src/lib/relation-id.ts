/** The id of a Payload relationship value, whether it was populated (`depth >= 1`) or not. */
export function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}
