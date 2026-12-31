import { customerEntity } from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { accountChangeErrors, canonicalPhoneSchema, commerceOperationErrors } from "../../shared/lib/index";
import { identityProofSchema } from "./identity-proof.schema";

const codeChallengeSchema = z.object({
  challengeToken: z.string().min(1),
  expiresAt: z.iso.datetime(),
  /** The code for the API to send; `null` in test OTP mode. It never leaves the service RPC. */
  send: z.object({ code: z.string().regex(/^\d{6}$/u), }).nullable(),
});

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
  /** Bumps the session version, so the API must renew the session of this customer. */
  changePassword: operation({
    errors: { ...commerceOperationErrors, ...accountChangeErrors, },
    input: z.object({
      customerId: customerEntity.idSchema,
      newPassword: z.string().min(8)
        .max(128),
      proof: identityProofSchema,
    }),
    output: z.object({
      sessionVersion: customerEntity.fields.sessionVersion.schema,
    }),
  }),
  /** Bumps the session version, so the API must renew the session of this customer. */
  confirmPhoneChange: operation({
    errors: { ...commerceOperationErrors, ...accountChangeErrors, },
    input: z.object({
      code: z.string().regex(/^\d{6}$/u),
      customerId: customerEntity.idSchema,
      phone: z.string().trim()
        .min(1),
    }),
    output: z.object({
      phone: canonicalPhoneSchema,
      sessionVersion: customerEntity.fields.sessionVersion.schema,
    }),
  }),
  /** Makes a code for the current number of the customer; the API sends it there. */
  requestIdentityCode: operation({
    errors: commerceOperationErrors,
    input: z.object({ customerId: customerEntity.idSchema, }),
    output: codeChallengeSchema.extend({ phone: canonicalPhoneSchema, }),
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
    output: codeChallengeSchema,
  }),
  /** Checks the proof, then makes a code for the new number; the API sends it there. */
  requestPhoneChange: operation({
    errors: { ...commerceOperationErrors, ...accountChangeErrors, },
    input: z.object({
      customerId: customerEntity.idSchema,
      phone: z.string().trim()
        .min(1),
      proof: identityProofSchema,
    }),
    output: codeChallengeSchema.extend({ phone: canonicalPhoneSchema, }),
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
