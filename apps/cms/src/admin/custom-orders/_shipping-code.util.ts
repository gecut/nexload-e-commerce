import { checkTrackingCode } from "@/shared/lib/tracking-code.util";

type ShippingCodeCheck = { message: string; ok: false } | { ok: true; trackingCode: string | undefined };

/**
 * The code that goes along with a shipping, or the sentence that says what is wrong with the typed one. A code that
 * is stored already stays out: sent again, it could replace a newer one of a colleague. The server cannot forget a
 * stored code, so an emptied box is refused; the parcel would leave with that code all the same.
 */
export function checkShippingCode(
  text: string,
  { required, stored }: { required: boolean; stored: string | null },
): ShippingCodeCheck {
  const checked = checkTrackingCode(text, required || stored !== null);

  if (!checked.ok) return checked;

  return { ok: true, trackingCode: checked.code === "" || checked.code === stored ? undefined : checked.code };
}
