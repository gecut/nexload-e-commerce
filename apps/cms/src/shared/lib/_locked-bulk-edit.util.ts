import type { Field } from "payload";

import { isHidden, isReadOnly } from "./_form-fields.util";
import { mapFields } from "./_map-fields.util";

/** Payload locks a virtual field itself, but only after the plugins. */
const isLocked = (field: Field) => (
  isReadOnly(field) || ("virtual" in field && Boolean(field.virtual))
);

/**
 * Takes every field that a page hides or locks for everybody out of the edit of several rows, because the picker of
 * Payload looks at neither. It runs after the form is arranged: a view entry can hide a field or show a hidden one.
 */
export const withoutLockedBulkEdit = (fields: Field[]): Field[] => mapFields(fields, (field) => (
  isHidden(field) || isLocked(field)
    ? { ...field, admin: { ...field.admin, disableBulkEdit: true } } as Field
    : field
));
