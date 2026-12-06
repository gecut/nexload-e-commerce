"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { authReturnParam, getSafeReturnUrl } from "@/shared/lib";

import { OtpForm } from "./_otp-form.comp.client";
import { useOtpSignIn } from "./_otp-sign-in.hook.client";
import { PasswordForm } from "./_password-form.comp.client";
import { usePasswordSignIn } from "./_password-sign-in.hook.client";
import { useSignInCompletion } from "./_sign-in-completion.hook.client";
import { AuthTabs } from "./_tabs.comp.client";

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
    <AuthTabs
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
  );
}
