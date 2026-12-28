import type { cmsOperations } from "@repo/contracts/cms";
import type { AuthChallengePurpose } from "@repo/schema/auth/auth-challenge";
import type { PayloadRequest } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import type { Customer } from "../../generated/payload-types";

import { consumeChallengeAttempt, matchesChallengeDigest } from "./_challenge.service";
import { checkCustomerPassword } from "./_password-check.service";

type ChangePassword = CMSOperationHandlers<typeof cmsOperations>["auth"]["changePassword"];
type IdentityProof = Parameters<ChangePassword>[0]["input"]["proof"];

type Refusal = { status: "too-many" } | { status: "wrong" };
type CodeCheck = Refusal | { challengeId: number; status: "correct" };

/** `challengeId` is the code to use up together with the change; null after a password. */
export type ProofCheck = Refusal | { challengeId: number | null; status: "correct" };

/** Counts the attempt in a transaction of its own, so it stays counted when the caller answers with an error. */
async function countAttempt(req: PayloadRequest, challengeId: number): Promise<boolean> {
  const started = await initTransaction(req);

  try {
    const counted = await consumeChallengeAttempt(req, challengeId);

    if (started) await commitTransaction(req);

    return counted;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

/**
 * Compares a code with the newest one that this customer got for this purpose on this phone; an older one is worthless.
 * A correct code is not used up yet. Call it outside a transaction.
 */
export async function checkCustomerCode(
  req: PayloadRequest,
  { code, ...bound }: { code: string; customerId: number; phone: string; purpose: AuthChallengePurpose },
): Promise<CodeCheck> {
  const { docs: [challenge] } = await req.payload.find({
    collection: "auth-challenges",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    sort: "-id",
    where: {
      and: [
        { customer: { equals: bound.customerId } },
        { phone: { equals: bound.phone } },
        { purpose: { equals: bound.purpose } },
      ],
    },
  });

  if (!challenge || challenge.consumedAt || Date.parse(challenge.expiresAt) <= Date.now()) return { status: "wrong" };
  if (!await countAttempt(req, challenge.id)) return { status: "too-many" };

  return matchesChallengeDigest(`${challenge.token}:${code}`, challenge.codeHash)
    ? { challengeId: challenge.id, status: "correct" }
    : { status: "wrong" };
}

/** Checks that the person behind an open session is the customer: by the current password, or by a code to the current number. */
export async function checkIdentityProof(
  req: PayloadRequest,
  customer: Pick<Customer, "id" | "phone">,
  proof: IdentityProof,
): Promise<ProofCheck> {
  return match(proof)
    .with({ kind: "code" }, ({ code }) => (
      checkCustomerCode(req, { code, customerId: customer.id, phone: customer.phone, purpose: "confirm-identity" })
    ))
    .with({ kind: "password" }, async ({ password }) => (
      match(await checkCustomerPassword(req, customer.id, password))
        .with("correct", () => ({ challengeId: null, status: "correct" }) as const)
        .with("locked", () => ({ status: "too-many" }) as const)
        .with("wrong", () => ({ status: "wrong" }) as const)
        .exhaustive()
    ))
    .exhaustive();
}
