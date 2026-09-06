import { verifyZibalPayment } from "./providers/zibal";
import { cms } from "../../lib/cms";

export async function verifyZibalCallback (providerReference: string) {
  const verification = await verifyZibalPayment(providerReference);
  return cms.operations.payments.recordVerification({
    provider: "zibal",
    providerData: {
      ...verification.providerData,
      success: verification.succeeded,
    },
    providerReference,
    verifiedAmount: verification.amount,
  }).then((result) => ({ orderId: result.orderId, status: result.status, }));
}
