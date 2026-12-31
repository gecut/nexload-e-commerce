import * as z from "zod";

/**
 * What a customer must give before the phone or the password changes: the current password, or the code that was sent
 * to the current number. An open session alone changes nothing.
 */
export const identityProofSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("password"),
    password: z.string().min(8)
      .max(128),
  }),
  z.object({
    code: z.string().regex(/^\d{6}$/u),
    kind: z.literal("code"),
  })
]);
