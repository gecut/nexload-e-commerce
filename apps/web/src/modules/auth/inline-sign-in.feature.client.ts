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
export function useInlineSignIn({ onSignedIn, sentCodesRef }: {
  onSignedIn: () => void;
  /** Keeps the codes for a sign-in that can be closed and opened again. */
  sentCodesRef?: RefObject<SentCodes>;
}) {
  const { completeSignIn, continueAfterNotice, finish, stage } = useInlineSignInCompletion({ onSignedIn });
  const otp = useOtpSignIn({ completeSignIn, returnUrl: null, sentCodesRef });
  const name = useNewCustomerName({ onSaved: finish });

  return { continueAfterNotice, name, otp, stage };
}
