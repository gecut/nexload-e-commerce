"use client";

import type { SkippedCartItem } from "@repo/contracts/cms";

import { Button, cn, InputOTP, Tabs } from "@heroui/react";
import { Restart as RestartIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";
import { Pen2 as PenIcon } from "@solar-icons/react-perf/category/messages/Linear";
import { Lock as LockIcon } from "@solar-icons/react-perf/category/security/Linear";
import { ClockCircle as ClockIcon } from "@solar-icons/react-perf/category/time/Linear";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";

import { AuthField } from "./_auth-field";
import { authReturnParam, getSafeReturnUrl } from "./_auth-return-url";
import { AuthStatus } from "./_auth-status";
import { AuthSubmitButton } from "./_auth-submit-button";
import { PhoneField } from "./_phone-field";
import { SkippedCartNotice } from "./_skipped-cart-notice";

const OTP_COUNTDOWN_SECONDS = 120;
const OTP_STORAGE_KEY = "nexload:otp-session";

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function UnifiedAuthCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "password" ? "password" : "otp";

  const [activeTab, setActiveTab] = useState<string | number>(initialTab);
  const returnUrl = getSafeReturnUrl(searchParams.get(authReturnParam));

  // OTP Flow States
  const [otpStep, setOtpStep] = useState<"phone" | "verify">("phone");
  const [phone, setPhone] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [code, setCode] = useState("");
  const [countdown, setCountdown] = useState(OTP_COUNTDOWN_SECONDS);
  const [isOtpPending, setIsOtpPending] = useState(false);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);

  // Password Flow States
  const [passwordPhone, setPasswordPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordPending, setIsPasswordPending] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);

  const [skippedCart, setSkippedCart] = useState<{ destination: string; items: SkippedCartItem[] } | null>(null);

  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  const goTo = useCallback((destination: string) => {
    router.push(destination);
    router.refresh();
  }, [router]);

  // The storefront reloads the merged cart from the server after navigation; skipped lines wait for «ادامه».
  const completeSignIn = useCallback((destination: string, skippedCartItems: SkippedCartItem[] | undefined) => {
    if (skippedCartItems && skippedCartItems.length > 0) {
      setSkippedCart({ destination, items: skippedCartItems });

      return;
    }
    goTo(destination);
  }, [goTo]);

  // Countdown timer effect
  useEffect(() => {
    if (otpStep === "verify" && countdown > 0) {
      countdownTimerRef.current = setTimeout(() => {
        setCountdown((prev) => prev - 1);
      }, 1_000);
    }

    return () => {
      if (countdownTimerRef.current) {
        clearTimeout(countdownTimerRef.current);
      }
    };
  }, [otpStep, countdown]);

  // Request OTP Handler
  async function handleRequestOtp(event?: React.FormEvent<HTMLFormElement>) {
    if (event) event.preventDefault();

    if (!phone || phone.length < 11 || !phone.startsWith("09")) {
      setOtpMessage(
        "لطفاً یک شماره موبایل معتبر ۱۱ رقمی (شروع با ۰۹) وارد کنید.",
      );

      return;
    }

    setOtpMessage(null);
    setIsOtpPending(true);

    try {
      const result = await api.auth.requestOtp({ phone });
      setChallengeToken(result.challengeToken);
      sessionStorage.setItem(
        OTP_STORAGE_KEY,
        JSON.stringify({ challengeToken: result.challengeToken, phone }),
      );
      setCode("");
      setCountdown(OTP_COUNTDOWN_SECONDS);
      setOtpStep("verify");
    } catch (error) {
      setOtpMessage(readableApiError(error));
    } finally {
      setIsOtpPending(false);
    }
  }

  // Verify OTP Handler
  const handleVerifyOtp = useCallback(
    async (codeToVerify: string) => {
      if (!challengeToken || codeToVerify.length !== 6 || isOtpPending) return;

      setOtpMessage(null);
      setIsOtpPending(true);

      try {
        const result = await api.auth.verifyOtp({
          challengeToken,
          code: codeToVerify,
          phone,
        });

        sessionStorage.removeItem(OTP_STORAGE_KEY);
        const destination =
          result.isNewCustomer || result.requiresProfileCompletion
            ? returnUrl
              ? `/auth/complete-profile?return=${encodeURIComponent(returnUrl)}`
              : "/auth/complete-profile"
            : (returnUrl ?? "/profile");

        completeSignIn(destination, result.skippedCartItems);
      } catch (error) {
        setOtpMessage(readableApiError(error));
        setIsOtpPending(false);
      }
    },
    [challengeToken, phone, isOtpPending, completeSignIn, returnUrl],
  );

  // Auto-submit OTP when 6 digits are typed
  function handleCodeChange(newCode: string) {
    setCode(newCode);
    if (newCode.length === 6 && !isOtpPending) {
      void handleVerifyOtp(newCode);
    }
  }

  // Resend OTP Handler
  async function handleResendOtp() {
    if (countdown > 0 || isOtpPending) return;
    await handleRequestOtp();
  }

  // Return to Phone Input Step
  function handleEditPhone() {
    setOtpStep("phone");
    setCode("");
    setOtpMessage(null);
  }

  // Password Login Handler
  async function handlePasswordLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!passwordPhone || passwordPhone.length < 11) {
      setPasswordMessage("لطفاً شماره موبایل خود را به طور کامل وارد کنید.");

      return;
    }

    if (!password || password.length < 8) {
      setPasswordMessage("رمز عبور باید حداقل ۸ کاراکتر باشد.");

      return;
    }

    setPasswordMessage(null);
    setIsPasswordPending(true);

    try {
      const result = await api.auth.loginWithPassword({
        password,
        phone: passwordPhone,
      });

      const destination = result.requiresProfileCompletion
        ? returnUrl
          ? `/auth/complete-profile?return=${encodeURIComponent(returnUrl)}`
          : "/auth/complete-profile"
        : (returnUrl ?? "/profile");

      completeSignIn(destination, result.skippedCartItems);
    } catch (error) {
      setPasswordMessage(readableApiError(error));
      setIsPasswordPending(false);
    }
  }

  if (skippedCart) {
    return <SkippedCartNotice items={skippedCart.items} onContinue={() => goTo(skippedCart.destination)} />;
  }

  return (
    <div className="space-y-6">
      <Tabs
        className="w-full"
        onSelectionChange={(key) => {
          setActiveTab(key);
          setOtpMessage(null);
          setPasswordMessage(null);
        }}
        selectedKey={activeTab}
      >
        <Tabs.ListContainer className="w-full">
          <Tabs.List
            className={cn(
              "border-border/50 bg-surface-secondary/50 grid w-full grid-cols-2 gap-1 rounded-2xl border p-1.5",
              "**:data-[slot=tabs-tab]:h-10",
              "**:data-[slot=tabs-tab]:w-full",
              "**:data-[slot=tabs-tab]:rounded-xl",
              "**:data-[slot=tabs-tab]:text-xs sm:**:data-[slot=tabs-tab]:text-sm",
              "**:data-[slot=tabs-tab]:font-bold",
              "duration-200 **:data-[slot=tabs-tab]:transition-all",
              "**:data-[slot=tabs-tab]:text-muted",
              "**:data-[slot=tabs-tab]:data-[hovered=true]:not-data-[selected=true]:text-foreground",
              "**:data-[slot=tabs-tab]:data-[hovered=true]:not-data-[selected=true]:bg-surface/60",
              "**:data-[slot=tabs-tab]:data-[pressed=true]:scale-[0.98]",
              "**:data-[slot=tabs-tab]:data-[selected=true]:bg-accent",
              "**:data-[slot=tabs-tab]:data-[selected=true]:text-accent-foreground",
              "shadow-accent/20 **:data-[slot=tabs-tab]:data-[selected=true]:shadow-sm",
              "**:data-[slot=tabs-tab]:data-[focus-visible=true]:ring-2",
              "**:data-[slot=tabs-tab]:data-[focus-visible=true]:ring-focus",
            )}
          >
            <Tabs.Tab id="otp">
              <span className="flex items-center justify-center gap-2">
                <PhoneIcon className="size-4 shrink-0" />
                <span>ورود با پیامک</span>
              </span>
            </Tabs.Tab>
            <Tabs.Tab id="password">
              <span className="flex items-center justify-center gap-2">
                <LockIcon className="size-4 shrink-0" />
                <span>ورود با رمز عبور</span>
              </span>
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>

        <Tabs.Panel className="pt-4" id="otp">
          {otpStep === "phone" ? (
            <form
              className="space-y-5"
              onSubmit={(e) => void handleRequestOtp(e)}
            >
              <PhoneField
                disabled={isOtpPending}
                label="شماره موبایل"
                onChange={setPhone}
                value={phone}
              />
              <AuthSubmitButton
                isDisabled={phone.length < 11}
                isPending={isOtpPending}
                pendingLabel="در حال ارسال کد…"
              >
                دریافت کد تأیید
              </AuthSubmitButton>
              {otpMessage ? <AuthStatus>{otpMessage}</AuthStatus> : null}
              <p className="text-muted text-center text-xs leading-relaxed">
                اگر حسابی نداشته باشید، با همین شماره حساب کاربری شما ساخته
                خواهد شد.
              </p>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="border-border/50 bg-surface-secondary/50 flex items-center justify-between gap-3 rounded-xl border p-3 text-sm">
                <div className="text-muted flex items-center gap-2">
                  <PhoneIcon className="text-muted size-4 shrink-0" />
                  <span className="text-xs sm:text-sm">کد ارسال شد به:</span>
                  <strong
                    className="text-foreground font-mono text-xs font-bold tracking-wider tabular-nums sm:text-sm"
                    dir="ltr"
                  >
                    {phone}
                  </strong>
                </div>
                <Button
                  className="text-muted hover:text-foreground gap-1 text-xs"
                  isDisabled={isOtpPending}
                  onPress={handleEditPhone}
                  size="sm"
                  variant="ghost"
                >
                  <PenIcon className="size-3.5" />
                  <span>ویرایش</span>
                </Button>
              </div>

              <div className="space-y-2">
                <label
                  className="text-foreground block text-center text-sm font-bold"
                  htmlFor="otp-input"
                >
                  کد ۶ رقمی پیامک‌شده را وارد کنید
                </label>
                <div className="flex justify-center" dir="ltr">
                  <InputOTP
                    autoFocus
                    id="otp-input"
                    inputMode="numeric"
                    isDisabled={isOtpPending}
                    maxLength={6}
                    onChange={handleCodeChange}
                    value={code}
                    variant="secondary"
                  >
                    <InputOTP.Group>
                      <InputOTP.Slot index={0} />
                      <InputOTP.Slot index={1} />
                      <InputOTP.Slot index={2} />
                      <InputOTP.Slot index={3} />
                      <InputOTP.Slot index={4} />
                      <InputOTP.Slot index={5} />
                    </InputOTP.Group>
                  </InputOTP>
                </div>
              </div>

              <div className="bg-surface-secondary/40 flex items-center justify-between rounded-xl px-3 py-2 text-xs">
                <span className="text-muted">کد را دریافت نکردید؟</span>
                {countdown > 0 ? (
                  <div className="text-muted flex items-center gap-1.5 font-medium">
                    <ClockIcon className="text-muted size-3.5" />
                    <span>ارسال مجدد تا</span>
                    <strong className="text-foreground font-mono font-bold tabular-nums">
                      {formatCountdown(countdown)}
                    </strong>
                  </div>
                ) : (
                  <Button
                    className="text-accent gap-1.5 text-xs"
                    isDisabled={isOtpPending}
                    onPress={() => void handleResendOtp()}
                    size="sm"
                    variant="ghost"
                  >
                    <RestartIcon className="size-3.5" />
                    <span>ارسال مجدد کد</span>
                  </Button>
                )}
              </div>

              <AuthSubmitButton
                isDisabled={code.length !== 6}
                isPending={isOtpPending}
                onPress={() => void handleVerifyOtp(code)}
                pendingLabel="در حال بررسی کد…"
              >
                تأیید و ادامه
              </AuthSubmitButton>

              {otpMessage ? <AuthStatus>{otpMessage}</AuthStatus> : null}
            </div>
          )}
        </Tabs.Panel>

        <Tabs.Panel className="pt-4" id="password">
          <form
            className="space-y-4"
            onSubmit={(e) => void handlePasswordLogin(e)}
          >
            <PhoneField
              disabled={isPasswordPending}
              label="شماره موبایل"
              onChange={setPasswordPhone}
              value={passwordPhone}
            />

            <AuthField
              inputProps={{
                autoComplete: "current-password",
                dir: "ltr",
                minLength: 8,
                onChange: (e) => setPassword(e.target.value),
                type: "password",
                value: password,
              }}
              isDisabled={isPasswordPending}
              isRequired
              label="رمز عبور"
              prefixIcon={<LockIcon className="size-4" />}
            />

            <AuthSubmitButton
              isDisabled={passwordPhone.length < 11 || password.length < 8}
              isPending={isPasswordPending}
              pendingLabel="در حال ورود…"
            >
              ورود به حساب
            </AuthSubmitButton>

            {passwordMessage ? (
              <AuthStatus>{passwordMessage}</AuthStatus>
            ) : null}

            <div className="flex justify-center pt-2">
              <Link
                className="text-accent text-xs font-bold transition-colors hover:underline"
                href={
                  returnUrl
                    ? `/auth/reset-password?return=${encodeURIComponent(returnUrl)}`
                    : "/auth/reset-password"
                }
              >
                رمز عبور را فراموش کرده‌ام
              </Link>
            </div>
          </form>
        </Tabs.Panel>
      </Tabs>
    </div>
  );
}
