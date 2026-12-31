import { oc } from "@orpc/contract";
import { customerEntity } from "@repo/schema";
import * as z from "zod";

import { canonicalPhoneSchema, emptyInputSchema } from "../../shared/lib/index";
import { skippedCartItemSchema } from "../carts/index";
import { identityProofSchema } from "./identity-proof.schema";

/** The login output field that lists the guest cart lines the merge skipped; absent when none was skipped. */
const loginCartOutput = { skippedCartItems: z.array(skippedCartItemSchema).optional(), };

/** A proof or a code allows few tries; the answer tells the customer to wait. */
const attemptErrors = {
  RATE_LIMITED: { message: "تعداد تلاش‌ها زیاد شد. چند دقیقه بعد دوباره امتحان کنید.", status: 429, },
} as const;

export const authApiContract = {
  /** Also sets a first password. Every other session of the customer ends; this one stays. */
  changePassword: oc.route({ method: "POST", path: "/auth/password/change", })
    .errors(attemptErrors)
    .input(z.object({
      newPassword: z.string().min(8)
        .max(128),
      proof: identityProofSchema,
    }))
    .output(z.object({ success: z.literal(true), })),
  /** The second step of a phone change, with the code that `requestPhoneChange` sent to the same new number. */
  confirmPhoneChange: oc.route({ method: "POST", path: "/auth/phone/change", })
    .errors(attemptErrors)
    .input(z.object({
      code: z.string().regex(/^\d{6}$/u),
      phone: z.string().trim()
        .min(1)
        .max(32),
    }))
    .output(z.object({ phone: canonicalPhoneSchema, })),
  loginWithPassword: oc.route({ method: "POST", path: "/auth/password/login", })
    .input(z.object({
      password: z.string().min(8)
        .max(128),
      phone: z.string().trim()
        .min(1)
        .max(32),
    }))
    .output(z.object({
      requiresProfileCompletion: z.boolean(),
      ...loginCartOutput,
      userId: customerEntity.idSchema,
    })),
  me: oc.route({ method: "GET", path: "/auth/me", })
    .input(emptyInputSchema)
    .output(z.object({
      displayName: z.string().trim()
        .min(1)
        .nullable(),
      /** False for a customer who signs in with codes only: the only proof is a code, and a new password is a first one. */
      hasPassword: z.boolean(),
      id: customerEntity.idSchema,
      phone: z.string().trim()
        .min(1),
      requiresProfileCompletion: z.boolean(),
    })),
  /** Sends a code to the current number of the signed-in customer, for an identity proof. */
  requestIdentityCode: oc.route({ method: "POST", path: "/auth/identity/code", })
    .input(emptyInputSchema)
    .output(z.object({ expiresAt: z.iso.datetime(), })),
  requestOtp: oc.route({ method: "POST", path: "/auth/otp/request", })
    .input(z.object({
      phone: z.string().trim()
        .min(1)
        .max(32),
    }))
    .output(z.object({
      challengeToken: z.string().min(1),
      expiresAt: z.iso.datetime(),
    })),
  requestPasswordReset: oc.route({ method: "POST", path: "/auth/password/reset/request", })
    .input(z.object({
      phone: z.string().trim()
        .min(1)
        .max(32),
    }))
    .output(z.object({
      challengeToken: z.string().min(1),
      expiresAt: z.iso.datetime(),
    })),
  /** The first step of a phone change: checks the proof, then sends a code to the new number. */
  requestPhoneChange: oc.route({ method: "POST", path: "/auth/phone/change/request", })
    .errors(attemptErrors)
    .input(z.object({
      phone: z.string().trim()
        .min(1)
        .max(32),
      proof: identityProofSchema,
    }))
    .output(z.object({ expiresAt: z.iso.datetime(), })),
  resetPassword: oc.route({ method: "POST", path: "/auth/password/reset", })
    .input(z.object({
      challengeToken: z.string().min(1),
      code: z.string().regex(/^\d{6}$/u),
      password: z.string().min(8)
        .max(128),
      phone: z.string().trim()
        .min(1)
        .max(32),
    }))
    .output(z.object({
      requiresProfileCompletion: z.boolean(),
      ...loginCartOutput,
      userId: customerEntity.idSchema,
    })),
  signOut: oc.route({ method: "POST", path: "/auth/sign-out", })
    .input(emptyInputSchema)
    .output(z.object({ success: z.literal(true), })),
  verifyOtp: oc.route({ method: "POST", path: "/auth/otp/verify", })
    .input(z.object({
      challengeToken: z.string().min(1),
      code: z.string().regex(/^\d{6}$/u),
      phone: z.string().trim()
        .min(1)
        .max(32),
    }))
    .output(z.object({
      isNewCustomer: z.boolean(),
      requiresProfileCompletion: z.boolean(),
      ...loginCartOutput,
      userId: customerEntity.idSchema,
    })),
};
