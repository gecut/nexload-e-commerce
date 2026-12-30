/**
 * The lengths of the fields of both inquiry forms, counted without the spaces around the text; from a `minLength` of 1
 * on, a field is required. The contract holds the same limits, but it would bring a schema library into the page.
 */
export const inquiryBounds = {
  businessName: { maxLength: 180, minLength: 2 },
  city: { maxLength: 120, minLength: 2 },
  email: { maxLength: 320, minLength: 0 },
  fullName: { maxLength: 160, minLength: 1 },
  message: { maxLength: 4_000, minLength: 3 },
  monthlyCapacity: { maxLength: 120, minLength: 0 },
  productCategories: { maxLength: 1_000, minLength: 2 },
  subject: { maxLength: 180, minLength: 2 },
  website: { maxLength: 500, minLength: 0 },
} as const;
