import { useState } from "react";

import { checkTrackingCode } from "@/shared/lib/tracking-code.util";

import { checkShippingCode } from "./_shipping-code.util";

type TrackingCodeInput = {
  /** Clears the refusal of the panel. */
  dismiss: () => void;
  required: boolean;
  stored: string | null;
};

/**
 * The box for the tracking code of a packed order. Until a person types, it shows the stored code, also a newer one
 * that a colleague has saved meanwhile. A wrong code gets its sentence, and `send` is not called.
 */
export function useTrackingCode({ dismiss, required, stored }: TrackingCodeInput): {
  field: { error: string | null; onChange: (text: string) => void; value: string };
  saveOnly: (send: (code: string) => Promise<boolean>) => Promise<void>;
  ship: (send: (code: string | undefined) => void) => void;
} {
  const [typed, setTyped] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const value = typed ?? stored ?? "";

  const refuse = (message: string) => {
    dismiss();
    setError(message);
  };

  return {
    field: {
      error,
      onChange: (text) => {
        setTyped(text);
        setError(null);
      },
      value,
    },
    saveOnly: async (send) => {
      const checked = checkTrackingCode(value, true);

      if (!checked.ok) refuse(checked.message);
      else if (await send(checked.code)) setTyped(null);
    },
    ship: (send) => {
      const checked = checkShippingCode(value, { required, stored });

      if (checked.ok) send(checked.trackingCode);
      else refuse(checked.message);
    },
  };
}
