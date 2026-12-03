import { cms } from "../../lib/cms";
import { verifyZibalPayment } from "./providers/zibal";
import { rialToToman } from "./rial";

export async function verifyZibalCallback (providerReference: string) {
  const verification = await verifyZibalPayment(providerReference);

  const verifiedAmountInToman = rialToToman(verification.amount);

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
