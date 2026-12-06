import type { TextField } from "payload";

// Text and number fields are unions of a single-value and a `hasMany` variant.
// Every semantic field here stores one value, so the `hasMany` variant is excluded.
export type NativeFieldPayload<TField> = Omit<
  Exclude<TField, { hasMany: true }>,
  "defaultValue" | "name"
>;

export type SemanticTextOptions = {
  access?: TextField["access"]
  description?: string
  hidden?: boolean
  index?: boolean
  label?: string
  nullable?: boolean
  readOnly?: boolean
  required?: boolean
  unique?: boolean
};
