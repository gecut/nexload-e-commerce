import { cms } from "../../lib/cms";
import { verifyZibalPayment } from "./providers/zibal";

export async function verifyZibalCallback (providerReference: string) {
  const verification = await verifyZibalPayment(providerReference);

  if (verification.amount % 10 !== 0) {
    throw new Error("Invalid payment amount returned by gateway: not divisible by 10 Rials.");
  }
  const verifiedAmountInToman = Math.floor(verification.amount / 10);

  return cms.operations.payments.recordVerification({
    provider: "zibal",
    providerData: {
      ...verification.providerData,
      success: verification.succeeded,
    },
    providerReference,
    verifiedAmount: verifiedAmountInToman,
  }).then((result) => ({ orderId: result.orderId, status: result.status, }));
}
