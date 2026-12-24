import { useState } from "react";

import { checkCodeToSend } from "./_code-to-send.util";

type TrackingCodeInput = {
  /** Clears the refusal of the panel. */
  dismiss: () => void;
  required: boolean;
  stored: string | null;
};

/**
 * The box for the tracking code of a packed order. Until a person types, it shows the stored code, also a newer one
 * that a colleague has saved meanwhile. A wrong code gets its sentence, and `send` is not called. `saveOnly` does not
 * call it for an unchanged code either.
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
      const checked = checkCodeToSend(value, { required: true, stored });

      if (!checked.ok) refuse(checked.message);
      else if (checked.trackingCode === undefined) {
        dismiss();
        setTyped(null);
      } else if (await send(checked.trackingCode)) setTyped(null);
    },
    ship: (send) => {
      const checked = checkCodeToSend(value, { required, stored });

      if (checked.ok) send(checked.trackingCode);
      else refuse(checked.message);
    },
  };
}
