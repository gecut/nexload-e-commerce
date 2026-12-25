import { checkTrackingCode } from "@/shared/lib/tracking-code.util";

type CodeCheck = { message: string; ok: false } | { ok: true; trackingCode: string | undefined };

/**
 * The code that a deed sends, or the sentence that says what is wrong with the typed one. A code that is stored
 * already is not sent: it could replace a newer one of a colleague. The server cannot forget a
 * stored code, so an emptied box is refused; the parcel would leave with that code all the same.
 */
export function checkCodeToSend(
  text: string,
  { required, stored }: { required: boolean; stored: string | null },
): CodeCheck {
  const checked = checkTrackingCode(text, required || stored !== null);

  if (!checked.ok) return checked;

  return { ok: true, trackingCode: checked.code === "" || checked.code === stored ? undefined : checked.code };
}

/** The same for the button that only saves the code. It always needs one, also where the shipping does not. */
export function checkCodeToSave(text: string, stored: string | null): CodeCheck {
  return checkCodeToSend(text, { required: true, stored });
}
