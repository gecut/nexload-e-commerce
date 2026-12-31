// Intentional copy: keep identical to apps/cms/src/shared/lib/_secret.util.ts and apps/web/src/shared/lib/_secret.util.ts.
// Tests for all three live in apps/api/src/shared/lib/_secret.util.test.ts.
import * as z from "zod";

export const DEVELOPMENT_SECRET = "development-only-change-me";

const MINIMUM_SECRET_LENGTH = 32;

// Production runtime enforces strong secrets; the Next.js build phase has no secrets to read.
export function enforceSecrets(env: { NODE_ENV?: string; NEXT_PHASE?: string }): boolean {
  return env.NODE_ENV === "production" && env.NEXT_PHASE !== "phase-production-build";
}

export function secretSchema(enforce: boolean): z.ZodType<string> {
  if (!enforce) return z.string().default(DEVELOPMENT_SECRET);

  return z.string()
    .min(MINIMUM_SECRET_LENGTH)
    .refine((value) => value !== DEVELOPMENT_SECRET, "must not be the development default");
}
