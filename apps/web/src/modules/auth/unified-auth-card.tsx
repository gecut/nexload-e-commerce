"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { AuthCardShell } from "./_auth-card-shell";
import { authReturnParam, getSafeReturnUrl } from "./_auth-return-url";
import { OtpForm } from "./_otp-form";
import { PasswordForm } from "./_password-form";
import { useOtpSignIn } from "./_use-otp-sign-in";
import { usePasswordSignIn } from "./_use-password-sign-in";
import { useSignInCompletion } from "./_use-sign-in-completion";

export function UnifiedAuthCard() {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "password" ? "password" : "otp";

  const [activeTab, setActiveTab] = useState<string | number>(initialTab);
  const returnUrl = getSafeReturnUrl(searchParams.get(authReturnParam));

  const { completeSignIn, skippedCartNotice } = useSignInCompletion();
  // Both flows keep their state here: react-aria Tabs unmounts the inactive panel.
  const otp = useOtpSignIn({ completeSignIn, returnUrl });
  const passwordSignIn = usePasswordSignIn({ completeSignIn, returnUrl });

  if (skippedCartNotice) return skippedCartNotice;

  return (
    <div className="space-y-6">
      <AuthCardShell
        activeTab={activeTab}
        onTabChange={(key) => {
          setActiveTab(key);
          otp.setOtpMessage(null);
          passwordSignIn.setPasswordMessage(null);
        }}
        otpPanel={<OtpForm otp={otp} />}
        passwordPanel={
          <PasswordForm passwordSignIn={passwordSignIn} returnUrl={returnUrl} />
        }
      />
    </div>
  );
}
