import { z } from "zod";

const durationSchema = z.number().int()
  .safe()
  .positive();

export const notificationDeliveryRetryPolicySchema = z.object({
  initialDelayMs: durationSchema,
  maxAttempts: z.number().int()
    .safe()
    .positive(),
  maxDelayMs: durationSchema,
  staleClaimAfterMs: durationSchema,
}).strict()
  .superRefine((
    value, context
  ) => {
    if (value.maxDelayMs < value.initialDelayMs) {
      context.addIssue({
        code: "custom",
        message: "maxDelayMs must be greater than or equal to initialDelayMs",
        path: ["maxDelayMs"],
      });
    }
  });

export type NotificationDeliveryRetryPolicy = z.infer<
  typeof notificationDeliveryRetryPolicySchema
>;

export const DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY
  = Object.freeze(notificationDeliveryRetryPolicySchema.parse({
    initialDelayMs: 60_000,
    maxAttempts: 5,
    maxDelayMs: 60 * 60_000,
    staleClaimAfterMs: 5 * 60_000,
  }));

export const notificationDeliveryRetryInputSchema = z.object({
  attempts: z.number().int()
    .safe()
    .positive(),
  claimedAt: z.iso.datetime().nullable(),
  failure: z.enum([
    "attempt-failed",
    "stale-claim"
  ]),
  now: z.iso.datetime(),
  policy: notificationDeliveryRetryPolicySchema.optional(),
}).strict();

export type NotificationDeliveryRetryInput = z.input<
  typeof notificationDeliveryRetryInputSchema
>;

export const notificationDeliveryRetryDecisionSchema = z.discriminatedUnion(
  "disposition", [
    z.object({ disposition: z.literal("unchanged"), }).strict(),
    z.object({
      disposition: z.literal("retry"),
      nextAttemptAt: z.iso.datetime(),
      status: z.literal("pending"),
    }).strict(),
    z.object({
      disposition: z.literal("terminal-failure"),
      failedAt: z.iso.datetime(),
      status: z.literal("failed"),
    }).strict(),
    z.object({
      disposition: z.literal("uncertain"),
      failedAt: z.iso.datetime(),
      status: z.literal("uncertain"),
    }).strict()
  ]
);

export type NotificationDeliveryRetryDecision = z.infer<
  typeof notificationDeliveryRetryDecisionSchema
>;

function retryDelay (
  attempts: number, policy: NotificationDeliveryRetryPolicy
): number {
  const maxUsefulExponent = Math.ceil(Math.log2(policy.maxDelayMs / policy.initialDelayMs));
  const exponent = Math.min(
    attempts - 1, maxUsefulExponent
  );

  return Math.min(
    policy.initialDelayMs * (2 ** exponent), policy.maxDelayMs
  );
}

export function planNotificationDeliveryRetry (rawInput: NotificationDeliveryRetryInput): NotificationDeliveryRetryDecision {
  const input = notificationDeliveryRetryInputSchema.parse(rawInput);
  const policy = input.policy ?? DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY;
  const nowMs = Date.parse(input.now);

  if (input.failure === "stale-claim" && input.claimedAt !== null) {
    const staleAt = Date.parse(input.claimedAt) + policy.staleClaimAfterMs;

    if (nowMs < staleAt) return { disposition: "unchanged", };
  }

  // A stale claim may already have reached the provider: it is recorded as uncertain and never sent again.
  if (input.failure === "stale-claim") {
    return {
      disposition: "uncertain",
      failedAt: input.now,
      status: "uncertain",
    };
  }

  if (input.attempts >= policy.maxAttempts) {
    return {
      disposition: "terminal-failure",
      failedAt: input.now,
      status: "failed",
    };
  }

  return {
    disposition: "retry",
    nextAttemptAt: new Date(nowMs + retryDelay(
      input.attempts, policy
    )).toISOString(),
    status: "pending",
  };
}
