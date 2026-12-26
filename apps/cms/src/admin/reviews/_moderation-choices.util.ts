import { match, P } from "ts-pattern";

import type { Review } from "@/generated/payload-types";

export type ModerationChoice = "approved" | "rejected";

/** The decisions that would change a review with this status. Without a status it is not saved yet. */
export function moderationChoices(status: Review["status"] | null | undefined): readonly ModerationChoice[] {
  return match(status)
    .returnType<readonly ModerationChoice[]>()
    .with("pending", () => ["approved", "rejected"])
    .with("approved", () => ["rejected"])
    .with("rejected", () => ["approved"])
    .with(P.nullish, () => [])
    .exhaustive();
}
