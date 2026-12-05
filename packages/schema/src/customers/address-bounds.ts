/**
 * Length bounds of the address fields, counted after trimming. The entity enforces them in the API and the CMS.
 * This module has no imports, so a browser form can reuse the bounds without the entity's Payload field factories.
 */
export const addressBounds = {
  addressLine: { minLength: 5, maxLength: 500, },
  city: { minLength: 1, maxLength: 100, },
  label: { maxLength: 100, },
  plaque: { minLength: 1, maxLength: 20, },
  recipientName: { minLength: 1, maxLength: 100, },
} as const;
