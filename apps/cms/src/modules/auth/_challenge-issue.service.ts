import type { AuthChallengePurpose } from "@repo/schema/auth/auth-challenge";
import type { PayloadRequest, Where } from "payload";

import { randomInt, randomUUID } from "node:crypto";

import { isUnderSmsDailyLimit, readSmsSettings } from "@/modules/sms";
import { cmsEnv, writeCmsEvent } from "@/shared/lib";

import { challengeCodeHash } from "./_challenge.service";
import { loginCode } from "./request-otp.util";

const CODE_LIFETIME_MS = 5 * 60_000;
const PHONE_PAUSE_MS = 60_000;
const CUSTOMER_WINDOW_MS = 60 * 60_000;
/** Codes of one purpose for one customer in an hour, whatever number they go to. */
const CUSTOMER_WINDOW_CODES = 5;

/** The code goes to `apps/api` over the authenticated service RPC, which sends it. It is never logged or stored in the clear. */
export type IssuedChallenge = { challengeToken: string; expiresAt: string; send: { code: string } | null };

/** Who gets the code and what it is good for. `customerId` binds it to a signed-in customer. */
type ChallengeRequest = { customerId?: number; phone: string; purpose: AuthChallengePurpose };

async function countSince(req: PayloadRequest, milliseconds: number, where: Where[]): Promise<number> {
  const { totalDocs } = await req.payload.count({
    collection: "auth-challenges",
    overrideAccess: false,
    req,
    where: { and: [...where, { createdAt: { greater_than: new Date(Date.now() - milliseconds).toISOString() } }] },
  });

  return totalDocs;
}

async function isLimited(req: PayloadRequest, { customerId, phone, purpose }: ChallengeRequest): Promise<boolean> {
  const ofPurpose = { purpose: { equals: purpose } };

  if (await countSince(req, PHONE_PAUSE_MS, [{ phone: { equals: phone } }, ofPurpose]) > 0) return true;
  if (
    customerId !== undefined
    && await countSince(req, CUSTOMER_WINDOW_MS, [{ customer: { equals: customerId } }, ofPurpose]) >= CUSTOMER_WINDOW_CODES
  ) return true;

  // A code counts against the limit of every phone, admin phones included.
  return !await isUnderSmsDailyLimit(req, await readSmsSettings(req), phone, { exemptAdminPhones: false });
}

/** Makes a code for a phone. Null when the phone or the customer got too many codes. */
export async function issueChallenge(req: PayloadRequest, request: ChallengeRequest): Promise<IssuedChallenge | null> {
  if (await isLimited(req, request)) return null;

  const { customerId, phone, purpose } = request;
  const challengeToken = randomUUID();
  const code = loginCode(cmsEnv.testOtpEnabled, () => randomInt(0, 1_000_000));
  const expiresAt = new Date(Date.now() + CODE_LIFETIME_MS).toISOString();
  const challenge = await req.payload.create({
    collection: "auth-challenges",
    data: {
      attempts: 0,
      codeHash: challengeCodeHash(challengeToken, code),
      customer: customerId ?? null,
      expiresAt,
      phone,
      purpose,
      token: challengeToken,
    },
    overrideAccess: true,
    req,
    user: req.user,
  });

  if (!cmsEnv.testOtpEnabled) return { challengeToken, expiresAt, send: { code } };

  // Test OTP mode: the code is the fixed test code, so `apps/api` sends no SMS.
  writeCmsEvent(
    "warn",
    { challengeId: challenge.id, event: "auth.login_code.test_mode_used", },
    "Login code not sent: test OTP mode is on",
  );

  return { challengeToken, expiresAt, send: null };
}
