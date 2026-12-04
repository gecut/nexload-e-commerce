import { cms } from "../../lib/cms";
import { verifyZibalPayment } from "./providers/zibal";
import { rialToToman } from "./rial";

export async function verifyZibalCallback (providerReference: string) {
  const verification = await verifyZibalPayment(providerReference);

  // Stop-gap until the completer replaces this file: an uncaptured verify is still an error here.
  if (verification.amountInRial === null) throw new Error("ZIBAL_VERIFY_NOT_CAPTURED");

  const verifiedAmountInToman = rialToToman(verification.amountInRial);

  return cms.operations.payments.recordVerification({
    provider: "zibal",
    providerData: {
      ...verification.providerData,
      success: verification.captured,
    },
    providerReference,
    verifiedAmount: verifiedAmountInToman,
  }).then((result) => ({ orderId: result.orderId, status: result.status, }));
}
