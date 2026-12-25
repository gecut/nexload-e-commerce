/**
 * The sentence that says what is wrong with a field. For an amount or a date that nobody can read, payload-fields draws
 * a sentence of its own and not the one of Payload.
 */
export const WRONG_FIELD_SENTENCE = [
  ".field-error",
  ".money-field > p[role='alert']",
  ".jalali-date-field > p[role='alert']",
].join(", ");
