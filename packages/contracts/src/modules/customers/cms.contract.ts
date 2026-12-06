import { addressEntity, createAddressInput, updateAddressInput, customerEntity as userEntity } from "@repo/schema";
import { z } from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { canonicalPhoneSchema, commerceOperationErrors } from "../../shared/lib/index";
import { addressOutputSchema } from "./projection.schema";

export const customersCmsContract = {
  completeProfile: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: userEntity.idSchema,
      firstName: z.string().trim()
        .min(1)
        .max(100),
      lastName: z.string().trim()
        .min(1)
        .max(100),
    }),
    output: z.object({
      customerId: userEntity.idSchema,
      fullName: z.string().trim()
        .min(1),
    }),
  }),
  createAddress: operation({
    errors: commerceOperationErrors,
    input: createAddressInput,
    output: addressOutputSchema,
  }),
  getSessionProfile: operation({
    errors: commerceOperationErrors,
    input: z.object({ customerId: userEntity.idSchema, }),
    output: z.object({
      displayName: z.string().trim()
        .min(1)
        .nullable(),
      phone: canonicalPhoneSchema,
      profileComplete: z.boolean(),
      userId: userEntity.idSchema,
    }),
  }),
  listAddresses: operation({
    errors: commerceOperationErrors,
    input: z.object({ customerId: userEntity.idSchema, }),
    output: z.array(addressOutputSchema),
  }),
  removeAddress: operation({
    errors: commerceOperationErrors,
    input: z.object({
      addressId: addressEntity.idSchema,
      customerId: userEntity.idSchema,
    }),
    output: z.object({ removed: z.literal(true), }),
  }),
  setDefaultAddress: operation({
    errors: commerceOperationErrors,
    input: z.object({
      addressId: addressEntity.idSchema,
      customerId: userEntity.idSchema,
    }),
    output: z.object({ addressId: addressEntity.idSchema, }),
  }),
  updateAddress: operation({
    errors: commerceOperationErrors,
    input: z.object({
      addressId: addressEntity.idSchema,
      customerId: userEntity.idSchema,
      data: updateAddressInput,
    }),
    output: addressOutputSchema,
  }),
} as const satisfies CMSOperationsTree;
