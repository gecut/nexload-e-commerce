import { oc } from "@orpc/contract";
import { customerEntity } from "@repo/schema";
import { z } from "zod";

import { emptyInputSchema } from "../../shared/lib/index";
import { skippedCartItemSchema } from "../carts/index";

/** The login output field that lists the guest cart lines the merge skipped; absent when none was skipped. */
const loginCartOutput = { skippedCartItems: z.array(skippedCartItemSchema).optional(), };

export const authApiContract = {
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
      id: customerEntity.idSchema,
      phone: z.string().trim()
        .min(1),
      requiresProfileCompletion: z.boolean(),
    })),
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
