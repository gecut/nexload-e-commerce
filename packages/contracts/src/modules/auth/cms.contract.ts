import { customerEntity } from "@repo/schema";
import { z } from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { canonicalPhoneSchema, commerceOperationErrors } from "../../shared/lib/index";

export const authCmsContract = {
  authenticatePassword: operation({
    errors: commerceOperationErrors,
    input: z.object({
      password: z.string().min(8)
        .max(128),
      phone: z.string().trim()
        .min(1),
    }),
    output: z.object({
      displayName: z.string().trim()
        .min(1)
        .nullable(),
      phone: canonicalPhoneSchema,
      profileComplete: z.boolean(),
      sessionVersion: customerEntity.fields.sessionVersion.schema,
      userId: customerEntity.idSchema,
    }),
  }),
  cancelChallenge: operation({
    errors: commerceOperationErrors,
    input: z.object({ challengeToken: z.string().min(1), }),
    output: z.object({ cancelled: z.boolean(), }),
  }),
  requestOtp: operation({
    errors: commerceOperationErrors,
    input: z.object({
      phone: z.string().trim()
        .min(1),
      purpose: z.enum([
        "login",
        "set-password"
      ]),
    }),
    output: z.object({
      challengeToken: z.string().min(1),
      expiresAt: z.iso.datetime(),
      /** The login code for the API to send; `null` in test OTP mode. It never leaves the service RPC. */
      send: z.object({ code: z.string().regex(/^\d{6}$/u), }).nullable(),
    }),
  }),
  revokeSessions: operation({
    errors: commerceOperationErrors,
    input: z.object({ customerId: customerEntity.idSchema, }),
    output: z.object({
      sessionVersion: customerEntity.fields.sessionVersion.schema,
    }),
  }),
  setPassword: operation({
    errors: commerceOperationErrors,
    input: z.object({
      password: z.string().min(8)
        .max(128),
      verificationToken: z.string().min(1),
    }),
    output: z.object({
      sessionVersion: customerEntity.fields.sessionVersion.schema,
      userId: customerEntity.idSchema,
    }),
  }),
  verifyOtp: operation({
    errors: commerceOperationErrors,
    input: z.object({
      challengeToken: z.string().min(1),
      code: z.string().regex(/^\d{6}$/u),
      phone: z.string().trim()
        .min(1),
    }),
    output: z.object({
      displayName: z.string().trim()
        .min(1)
        .nullable(),
      isNewCustomer: z.boolean(),
      phone: canonicalPhoneSchema,
      profileComplete: z.boolean(),
      sessionVersion: customerEntity.fields.sessionVersion.schema,
      userId: customerEntity.idSchema,
      verificationToken: z.string().min(1),
    }),
  }),
} as const satisfies CMSOperationsTree;
