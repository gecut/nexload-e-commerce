import { zibalDescriptor } from "@repo/contracts/payment-descriptors";

import { mockDescriptor } from "@nexload-sdk/payment";

/**
 * The payment method types the CMS registers with the SDK, with their timing. The mock type stays in every
 * environment: it is the `payment-methods.type` enum, and a schema that depends on NODE_ENV would drop `mock` from a
 * migration generated under production. A live mock method cannot take a payment anyway: the API registers the mock
 * adapter only outside production, so its start fails.
 */
export const PAYMENT_METHOD_TYPES = [zibalDescriptor, mockDescriptor] as const;
