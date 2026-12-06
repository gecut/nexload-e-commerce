import type { PayloadRequest } from "payload";

import type { SmsTemplateSendResult } from "../sms/send-sms";

import { writeCmsError } from "../../shared/lib/logging.service";
import { type OtpDelivery, otpDeliveryOutcome } from "./request-otp";

async function deleteChallenge(req: PayloadRequest, challengeId: number): Promise<void> {
  // System cleanup of our own challenge; the collection denies delete to every principal.
  await req.payload.delete({ collection: "auth-challenges", id: challengeId, overrideAccess: true, req, });
}

/**
 * Sends the login code of a committed challenge. A send that fails or throws deletes the challenge,
 * so the 60-second limit and the daily count do not lock the customer out of a code they never got.
 */
export async function sendLoginCode(
  req: PayloadRequest,
  challengeId: number,
  send: () => Promise<SmsTemplateSendResult>,
  nodeEnv: string,
): Promise<OtpDelivery> {
  const startedAt = Date.now();
  let delivery: OtpDelivery;

  try {
    delivery = otpDeliveryOutcome(await send(), nodeEnv);
  } catch (error) {
    writeCmsError(
      {
        component: "operation",
        durationMs: Math.max(0, Date.now() - startedAt),
        event: "auth.login_code.send_failed",
        outcome: "failure",
      },
      error,
      "Login code send failed",
    );
    delivery = "failed";
  }
  if (delivery === "failed") await deleteChallenge(req, challengeId);

  return delivery;
}
