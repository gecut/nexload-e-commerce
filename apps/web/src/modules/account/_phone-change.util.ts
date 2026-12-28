import { match } from "ts-pattern";

import type { ProofKind, RefusedChange } from "./_change.util";

/**
 * `details`: the new number, with the password when that is the proof. `identity`: the code to the current number, only
 * without a password. `confirm`: the code to the new number.
 */
export type PhoneChangeStep = "confirm" | "details" | "identity";

export type PhoneChangeTurn = {
  /** Whether the code to the current number can be shown again without sending another one. */
  keepsIdentityCode: boolean;
  /** Where the customer goes on; null keeps the open step. */
  step: null | PhoneChangeStep;
};

/** Where a refusal takes the phone change, and whether the proof the customer typed is still good. */
export function turnAfterRefusal(
  { isProofSpent, place }: Pick<RefusedChange, "isProofSpent" | "place">,
  proofKind: ProofKind,
): PhoneChangeTurn {
  return match(place)
    .with("phone", () => ({
      keepsIdentityCode: !isProofSpent,
      step: "details" as const,
    }))
    .with("proof", () => ({
      keepsIdentityCode: false,
      step: proofKind === "code" ? ("identity" as const) : ("details" as const),
    }))
    .with("form", () => ({
      keepsIdentityCode: !isProofSpent,
      step: isProofSpent ? ("details" as const) : null,
    }))
    .with("code", "newPassword", () => ({
      keepsIdentityCode: !isProofSpent,
      step: null,
    }))
    .exhaustive();
}
