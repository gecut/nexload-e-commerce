import type { CollectionBeforeChangeHook, Field, TextFieldSingleValidation } from "payload";

import { text } from "payload/shared";

import type { Customer } from "../../generated/payload-types";

const SIGN_IN_FIELDS = [
  "passwordChangedAt",
  "passwordFailedAttempts",
  "passwordHash",
  "passwordLockUntil",
  "phone",
] as const satisfies readonly (keyof Customer)[];

/**
 * Keeps an update from writing a sign-in value that it does not change. Payload fills the missing fields of an update
 * from an unlocked read of the row, so saving a name could bring the old password or phone back when the change
 * committed in between, and with it the access of whoever knew them.
 */
export const omitUnchangedSignInFields: CollectionBeforeChangeHook<Customer> = ({ data, operation, originalDoc }) => {
  if (operation !== "update") return data;

  for (const field of SIGN_IN_FIELDS) {
    if (data[field] === originalDoc?.[field]) delete data[field];
  }

  return data;
};

/** The check of the entity, for every write that sends a phone. */
const phoneValidation = (own: TextFieldSingleValidation): TextFieldSingleValidation => (value, options) => (
  options.operation === "update" && value === undefined ? true : own(value, options)
);

/** Accepts the required phone left out of an update by `omitUnchangedSignInFields`; applied after `payloadFields(...)`. */
export function withPhoneValidation(fields: Field[]): Field[] {
  return fields.map((field) => (
    field.type === "text" && field.name === "phone" && !field.hasMany
      ? { ...field, validate: phoneValidation(field.validate ?? text) }
      : field
  ));
}
