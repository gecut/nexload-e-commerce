/** The declared API errors a declared CMS error with the same code answers with; `_cms-error.constants.test.ts` pins them to the contract. */
export const cmsMappedErrorCodes = [
  "BAD_REQUEST",
  "CONFLICT",
  "FORBIDDEN",
  "NOT_FOUND",
  "PHONE_IN_USE",
  "PRICE_CHANGED",
  "RATE_LIMITED",
  "UNAUTHORIZED",
  "WRONG_CODE",
  "WRONG_PROOF"
] as const;

/** The declared API errors only the API raises: a CMS error never maps to them. */
export const apiOwnedErrorCodes = ["INTERNAL_SERVER_ERROR", "SMS_DELIVERY_FAILED"] as const;
