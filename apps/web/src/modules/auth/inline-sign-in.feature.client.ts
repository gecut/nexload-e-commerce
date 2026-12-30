"use client";

import type { RefObject } from "react";

import type { SentCodes } from "./_sent-code.feature.client";

import { useInlineSignInCompletion } from "./_inline-sign-in-completion.feature.client";
import { useNewCustomerName } from "./_new-customer-name.feature.client";
import { useOtpSignIn } from "./_otp-sign-in.feature.client";

/**
 * The SMS-code sign-in inside another flow: phone, code, and the name when the profile needs one. `stage` tells which of
 * them the visitor is at. It never navigates; `onSignedIn` runs once the visitor is signed in and named.
 */
export function useInlineSignIn({ onRecognised, onSignedIn, sentCodesRef }: {
  /** Runs when the visitor is signed in but a notice or the name still comes first. A way back leads nowhere from then on. */
  onRecognised?: () => void;
  onSignedIn: () => void;
  /** Keeps the codes for a sign-in that can be closed and opened again. */
  sentCodesRef?: RefObject<SentCodes>;
}) {
  const { completeSignIn, continueAfterNotice, finish, stage } = useInlineSignInCompletion({ onRecognised, onSignedIn });
  const otp = useOtpSignIn({ completeSignIn, returnUrl: null, sentCodesRef });
  const name = useNewCustomerName({ onSaved: finish });

  return { continueAfterNotice, name, otp, stage };
}
